const screens = new Set(["home", "workout", "classes", "membership", "explore", "feeds"]);

export function previewScreen(path: string) {
  return screens.has(path.replace(/^\/(en|vi|ja)\//, "").replace(/\/$/, ""));
}
