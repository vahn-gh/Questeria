#import <QuesteriaAuthSpec/QuesteriaAuthSpec.h>
#import <React-RCTAppDelegate/RCTDefaultReactNativeFactoryDelegate.h>

#import "Questeria-Swift.h"

@interface RCTNativeAuth : NSObject <NativeAuthSpec>
@end

@implementation RCTNativeAuth {
  AuthSessionStorage *_storage;
}

- (instancetype)init
{
  if ((self = [super init])) {
    _storage = [AuthSessionStorage new];
  }
  return self;
}

+ (NSString *)moduleName
{
  return @"NativeAuth";
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeAuthSpecJSI>(params);
}

- (void)saveSession:(JS::NativeAuth::SessionRecord &)record
            resolve:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  NSError *error = nil;
  [_storage saveSession:@{
    @"accountId": record.accountId(),
    @"accessToken": record.accessToken(),
    @"refreshToken": record.refreshToken(),
    @"apiOrigin": record.apiOrigin()
  } error:&error];
  if (error) {
    reject(@"session_save_failed", @"Could not save the session.", nil);
  } else {
    resolve(nil);
  }
}

- (void)loadSession:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  NSError *error = nil;
  NSObject *record = [_storage loadSessionAndReturnError:&error];
  if (error) {
    reject(@"session_restore_failed", @"Could not load the session.", nil);
  } else {
    resolve(record);
  }
}

- (void)clearSession:(RCTPromiseResolveBlock)resolve
              reject:(RCTPromiseRejectBlock)reject
{
  NSError *error = nil;
  [_storage clearSessionAndReturnError:&error];
  if (error) {
    reject(@"session_clear_failed", @"Could not clear the session.", nil);
  } else {
    resolve(nil);
  }
}

@end
