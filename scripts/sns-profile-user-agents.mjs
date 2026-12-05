// Representative User-Agents for the SNS profile device routing. Used by the unit
// test and by the live verification after deploy.
export const snsProfileUserAgents = [
  { label: "iPhone Safari", device: "apple", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1" },
  { label: "X in-app (iPhone)", device: "apple", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/11.20" },
  { label: "Instagram in-app (iPhone)", device: "apple", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22F76 Instagram 385.0.0.25.80 (iPhone15,3; iOS 18_5; ja_JP; ja; scale=3.00; 1290x2796; 731234567)" },
  { label: "Threads in-app (iPhone)", device: "apple", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22F76 Barcelona 385.0.0.25.80 (iPhone15,3; iOS 18_5; ja_JP; ja; scale=3.00; 1290x2796; 731234567)" },
  { label: "iPad Safari (desktop UA)", device: "apple", ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15" },
  { label: "Android Chrome", device: "android", ua: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36" },
  { label: "X in-app (Android)", device: "android", ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 TwitterAndroid" },
  { label: "Instagram in-app (Android)", device: "android", ua: "Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 Instagram 385.0.0.47.74 Android (34/14; 480dpi; 1080x2340; samsung; SM-S911B; dm1q; qcom; ja_JP; 731234567)" },
  { label: "Threads in-app (Android)", device: "android", ua: "Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 Barcelona 385.0.0.47.74 Android (34/14; 480dpi; 1080x2340; samsung; SM-S911B; dm1q; qcom; ja_JP; 731234567)" },
  { label: "Windows Chrome", device: "other", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36" },
  { label: "Link preview bot", device: "other", ua: "Twitterbot/1.0" }
];

export const expectedLocation = (route, device, acceptLanguage = "ja") =>
  device === "apple" ? route.apple : device === "android" ? route.android : acceptLanguage.startsWith("ja") ? route.other.ja : route.other.default;
