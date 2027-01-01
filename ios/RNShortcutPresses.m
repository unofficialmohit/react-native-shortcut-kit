#import "RNShortcutPresses.h"

#import <objc/runtime.h>

NSString *const RNShortcutJSONKey = @"com.shortcutkit.json";

typedef void (^RNPressHandler)(id, id, UIApplicationShortcutItem *, void (^)(BOOL));
typedef void (*RNPressMethod)(id, SEL, id, UIApplicationShortcutItem *, void (^)(BOOL));
typedef void (^RNConnectHandler)(id, UIScene *, UISceneSession *, UISceneConnectionOptions *);
typedef void (*RNConnectMethod)(id, SEL, UIScene *, UISceneSession *, UISceneConnectionOptions *);
typedef void (*RNSetDelegateMethod)(id, SEL, id);
typedef Class (*RNDelegateClassMethod)(id, SEL);

/** Only used while synchronized on the class. */
static void (^currentRequest)(NSString *);
static NSString *waiting;

static NSString *JSONFromItem(UIApplicationShortcutItem *item)
{
  id json = item.userInfo[RNShortcutJSONKey];
  if ([json isKindOfClass:NSString.class]) {
    return json;
  }
  // A shortcut from Info.plist, or one that other code has added.
  NSMutableDictionary *shortcut = [@{@"id" : item.type, @"title" : item.localizedTitle} mutableCopy];
  shortcut[@"subtitle"] = item.localizedSubtitle;
  NSData *data = [NSJSONSerialization dataWithJSONObject:shortcut options:0 error:nil];
  return [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding];
}

static void AddPress(UIApplicationShortcutItem *item)
{
  @synchronized(RNShortcutPresses.class) {
    void (^request)(NSString *) = currentRequest;
    currentRequest = nil;
    if (request) {
      request(JSONFromItem(item));
    } else {
      waiting = JSONFromItem(item);
    }
  }
}

/**
 * Replaces a method, or adds it if there is none. `makeBlock` gets the previous
 * implementation, which can be one of a superclass.
 */
static void ReplaceMethod(Class target, SEL selector, const char *types, id (^makeBlock)(IMP _Nullable))
{
  // All implementations that were made here, to never replace one of them.
  static NSMutableSet<NSValue *> *replacements;
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    replacements = [NSMutableSet new];
  });
  Method method = class_getInstanceMethod(target, selector);
  IMP previous = method ? method_getImplementation(method) : NULL;
  if (previous && [replacements containsObject:[NSValue valueWithPointer:(void *)previous]]) {
    return;
  }
  IMP replacement = imp_implementationWithBlock(makeBlock(previous));
  [replacements addObject:[NSValue valueWithPointer:(void *)replacement]];
  class_replaceMethod(target, selector, replacement, types);
}

/** `selector` has the same parameters in the delegates of apps and of scenes. */
static void WatchPresses(Class delegateClass, SEL selector)
{
  ReplaceMethod(delegateClass, selector, "v@:@@@?", ^id(IMP previous) {
    RNPressHandler handler =
        ^(id delegate, id sender, UIApplicationShortcutItem *item, void (^completionHandler)(BOOL)) {
          AddPress(item);
          if (previous) {
            ((RNPressMethod)previous)(delegate, selector, sender, item, completionHandler);
          } else {
            completionHandler(YES);
          }
        };
    return handler;
  });
}

/** Apps with scenes only learn here which shortcut has started them. */
static void WatchConnections(Class delegateClass)
{
  SEL selector = @selector(scene:willConnectToSession:options:);
  ReplaceMethod(delegateClass, selector, "v@:@@@", ^id(IMP previous) {
    RNConnectHandler handler =
        ^(id delegate, UIScene *scene, UISceneSession *session, UISceneConnectionOptions *options) {
          // Before the app continues, because it starts React Native.
          if (options.shortcutItem) {
            AddPress(options.shortcutItem);
          }
          if (previous) {
            ((RNConnectMethod)previous)(delegate, selector, scene, session, options);
          }
        };
    return handler;
  });
}

/** UIKit remembers the methods of a delegate, so they are added before it is used. */
static void WatchAppDelegate(void)
{
  SEL selector = @selector(setDelegate:);
  ReplaceMethod(UIApplication.class, selector, "v@:@", ^id(IMP previous) {
    return ^(UIApplication *application, id delegate) {
      if (delegate) {
        WatchPresses([delegate class], @selector(application:performActionForShortcutItem:completionHandler:));
      }
      ((RNSetDelegateMethod)previous)(application, selector, delegate);
    };
  });
}

/** A scene asks for the class of its delegate and creates it, without calling `setDelegate:`. */
static void WatchSceneDelegates(void)
{
  SEL selector = @selector(delegateClass);
  ReplaceMethod(UISceneConfiguration.class, selector, "#@:", ^id(IMP previous) {
    return ^Class(UISceneConfiguration *configuration) {
      Class delegateClass = ((RNDelegateClassMethod)previous)(configuration, selector);
      if (delegateClass) {
        WatchConnections(delegateClass);
        WatchPresses(delegateClass, @selector(windowScene:performActionForShortcutItem:completionHandler:));
      }
      return delegateClass;
    };
  });
}

@implementation RNShortcutPresses

+ (void)load
{
  WatchAppDelegate();
  WatchSceneDelegates();
}

+ (NSString *)take
{
  @synchronized(self) {
    NSString *json = waiting;
    waiting = nil;
    return json;
  }
}

+ (void)waitForNext:(void (^)(NSString *))request
{
  @synchronized(self) {
    NSString *json = [self take];
    if (json) {
      request(json);
    } else {
      currentRequest = request;
    }
  }
}

+ (void)cancel:(void (^)(NSString *))request
{
  @synchronized(self) {
    if (currentRequest == request) {
      currentRequest = nil;
    }
  }
}

@end
