#import <UIKit/UIKit.h>

NS_ASSUME_NONNULL_BEGIN

/** The shortcut as JavaScript described it, in `userInfo` of a shortcut item. */
extern NSString *const RNShortcutJSONKey;

/**
 * Notices presses without changes to the app, hands them over to JavaScript, and
 * keeps the last one until it asks for it.
 */
@interface RNShortcutPresses : NSObject

/** Returns the press that came before, if there was one. */
+ (nullable NSString *)take;

/** Calls `request` once, with the next press. */
+ (void)waitForNext:(void (^)(NSString *json))request;

/** Has to be called when JavaScript ends, or the next press would be lost. */
+ (void)cancel:(nullable void (^)(NSString *json))request;

@end

NS_ASSUME_NONNULL_END
