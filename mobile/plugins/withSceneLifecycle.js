/**
 * Apps built with Xcode 27 must use scenes, or iOS 27 stops them at launch.
 * The native template of Expo SDK 54 does not, so this plugin adds a SceneDelegate.
 * Remove it after upgrading to an Expo SDK whose template has its own (58 or later).
 */
const { withAppDelegate, withInfoPlist, withPodfile } = require('expo/config-plugins');

const START = /#if os\(iOS\) \|\| os\(tvOS\)\n\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)[\s\S]*?#endif\n/;

const SCENE_DELEGATE = `
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let windowScene = scene as? UIWindowScene,
      let appDelegate = UIApplication.shared.delegate as? AppDelegate else { return }
    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window

    // With scenes, iOS no longer passes the link that opened the app in the launch options.
    var launchOptions = appDelegate.launchOptions ?? [:]
    if let url = options.urlContexts.first?.url {
      launchOptions[.url] = url
    }
    self.scene(scene, openURLContexts: options.urlContexts)
    options.userActivities.forEach { self.scene(scene, continue: $0) }

    appDelegate.reactNativeFactory?.startReactNative(withModuleName: "main", in: window, launchOptions: launchOptions)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    guard let appDelegate = UIApplication.shared.delegate as? AppDelegate else { return }
    for context in contexts {
      _ = appDelegate.application(UIApplication.shared, open: context.url, options: [:])
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    guard let appDelegate = UIApplication.shared.delegate as? AppDelegate else { return }
    _ = appDelegate.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
  }
}
`;

// Xcode 27 refuses to build libraries for iOS versions before 15.
const POD_TARGETS = `
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |config|
        if config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'].to_f < 15.1
          config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.1'
        end
      end
    end
`;

/** Replaces text in a generated file; stops the build if the Expo template has changed. */
function replace(contents, search, replacement) {
  const result = contents.replace(search, () => replacement);
  if (result === contents) throw new Error(`withSceneLifecycle: not found in the native template: ${search}`);
  return result;
}

module.exports = (config) => {
  config = withInfoPlist(config, (c) => {
    c.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return c;
  });

  config = withAppDelegate(config, (c) => {
    let { contents } = c.modResults;
    if (!contents.includes('class SceneDelegate')) {
      contents = replace(contents, START, '    self.launchOptions = launchOptions\n');
      contents = replace(
        contents,
        '  var window: UIWindow?\n',
        '  var window: UIWindow?\n  var launchOptions: [UIApplication.LaunchOptionsKey: Any]?\n',
      );
      c.modResults.contents = contents + SCENE_DELEGATE;
    }
    return c;
  });

  return withPodfile(config, (c) => {
    if (!c.modResults.contents.includes(POD_TARGETS)) {
      const end = '\n  end\nend\n';
      const { contents } = c.modResults;
      if (!contents.endsWith(end)) throw new Error('withSceneLifecycle: unexpected end of the Podfile template');
      c.modResults.contents = contents.slice(0, -end.length) + '\n' + POD_TARGETS + '  end\nend\n';
    }
    return c;
  });
};
