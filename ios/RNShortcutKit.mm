#import "RNShortcutKit.h"

#import <UIKit/UIKit.h>

#import "RNShortcutPresses.h"

@implementation RNShortcutKit {
  void (^_pressRequest)(NSString *);
}

RCT_EXPORT_MODULE(ShortcutKit)

- (void)setShortcuts:(NSArray *)shortcuts
             resolve:(RCTPromiseResolveBlock)resolve
              reject:(RCTPromiseRejectBlock)reject
{
  dispatch_async(dispatch_get_main_queue(), ^{
    NSMutableArray<UIApplicationShortcutItem *> *items = [NSMutableArray new];
    NSMutableArray<NSString *> *withoutIcon = [NSMutableArray new];
    for (NSDictionary *shortcut in shortcuts) {
      UIApplicationShortcutIcon *icon = [self iconFor:shortcut];
      if (!icon) {
        [withoutIcon addObject:shortcut[@"id"]];
      }
      [items addObject:[[UIApplicationShortcutItem alloc] initWithType:shortcut[@"id"]
                                                        localizedTitle:shortcut[@"title"]
                                                     localizedSubtitle:shortcut[@"subtitle"]
                                                                  icon:icon
                                                              userInfo:@{RNShortcutJSONKey : shortcut[@"json"]}]];
    }
    UIApplication.sharedApplication.shortcutItems = items;
    resolve(withoutIcon);
  });
}

/** The first of the icons of a shortcut that exists. */
- (UIApplicationShortcutIcon *)iconFor:(NSDictionary *)shortcut
{
  if (shortcut[@"icon"]) {
    NSString *name = [@"shortcut_kit_" stringByAppendingString:shortcut[@"icon"]];
    if ([UIImage imageNamed:name]) {
      return [UIApplicationShortcutIcon iconWithTemplateImageName:name];
    }
  }
  // Symbols can be newer than the version of iOS.
  if (shortcut[@"iosSymbol"] && [UIImage systemImageNamed:shortcut[@"iosSymbol"]]) {
    return [UIApplicationShortcutIcon iconWithSystemImageName:shortcut[@"iosSymbol"]];
  }
  if (shortcut[@"iosSystemIcon"]) {
    return [UIApplicationShortcutIcon
        iconWithType:(UIApplicationShortcutIconType)[shortcut[@"iosSystemIcon"] integerValue]];
  }
  return nil;
}

- (void)getShortcuts:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  dispatch_async(dispatch_get_main_queue(), ^{
    NSMutableArray<NSString *> *result = [NSMutableArray new];
    for (UIApplicationShortcutItem *item in UIApplication.sharedApplication.shortcutItems) {
      id json = item.userInfo[RNShortcutJSONKey];
      if ([json isKindOfClass:NSString.class]) {
        [result addObject:json];
      }
    }
    resolve(result);
  });
}

- (NSNumber *)canPinShortcuts
{
  return @NO;
}

- (void)pinShortcut:(JS::NativeShortcutKit::NativeShortcut &)shortcut
            resolve:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  resolve(@NO);
}

- (NSString *)takePress
{
  return [RNShortcutPresses take];
}

- (void)waitForPress:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  _pressRequest = ^(NSString *json) {
    resolve(json);
  };
  [RNShortcutPresses waitForNext:_pressRequest];
}

- (void)invalidate
{
  [RNShortcutPresses cancel:_pressRequest];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeShortcutKitSpecJSI>(params);
}

@end
