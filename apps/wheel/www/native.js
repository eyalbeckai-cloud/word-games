/* native.js – connects the game to Android (AdMob ads + system share) when it
   runs inside the Capacitor app. In a normal browser it does nothing, and the
   game keeps using its built-in stand-ins. Ad unit IDs live in ads-config.js. */
(function () {
  'use strict';
  var C = window.Capacitor;
  var isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  window.Native = { isNative: isNative };
  if (!isNative) return;

  function plugin(name) {
    if (window.capacitorExports && window.capacitorExports.registerPlugin) return window.capacitorExports.registerPlugin(name);
    return C.Plugins && C.Plugins[name];
  }
  var AdMob = plugin('AdMob'), SharePl = plugin('Share');
  var cfg = window.AD_CONFIG || {};
  var MIN_GAP_MS = 90 * 1000;          // at most one interstitial per 90s
  var lastInterstitial = Date.now();   // no interstitial in the first 90s of a session
  var rLoaded = false, iLoaded = false, rLoading = null, iLoading = null;

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function once(event) {
    var handle = null;
    var p = new Promise(function (res) {
      AdMob.addListener(event, function (d) { res({ event: event, data: d }); }).then(function (h) { handle = h; });
    });
    p.remove = function () { try { handle && handle.remove(); } catch (e) {} };
    return p;
  }

  function loadRewarded() {
    if (rLoaded) return Promise.resolve(true);
    if (!rLoading) rLoading = AdMob.prepareRewardVideoAd({ adId: cfg.rewarded })
      .then(function () { rLoaded = true; return true; }, function () { return false; })
      .then(function (ok) { rLoading = null; return ok; });
    return rLoading;
  }
  function loadInterstitial() {
    if (iLoaded) return Promise.resolve(true);
    if (!iLoading) iLoading = AdMob.prepareInterstitial({ adId: cfg.interstitial })
      .then(function () { iLoaded = true; return true; }, function () { return false; })
      .then(function (ok) { iLoading = null; return ok; });
    return iLoading;
  }

  var ready = (async function () {
    try {
      try {
        var info = await AdMob.requestConsentInfo();
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
      } catch (e) {}
      await AdMob.initialize({});
      loadRewarded(); loadInterstitial();
      return true;
    } catch (e) { return false; }
  })();

  var ads = {
    /* Resolves true if the player should get the reward. When no ad can be
       shown (offline / no fill) the reward is given anyway, so players are
       never stuck. */
    rewarded: async function () {
      if (!(await ready)) return true;
      var ok = rLoaded || await Promise.race([loadRewarded(), sleep(4000).then(function () { return false; })]);
      if (!ok) return true;
      rLoaded = false;
      var got = false;
      var rew = once('onRewardedVideoAdReward'), dis = once('onRewardedVideoAdDismissed'), fail = once('onRewardedVideoAdFailedToShow');
      rew.then(function () { got = true; });
      try {
        var shown = AdMob.showRewardVideoAd().then(function () { got = true; }, function () { got = true; return 'failed'; });
        await Promise.race([dis, fail, shown.then(function (x) { if (x === 'failed') return x; return dis; })]);
        await sleep(250);
      } catch (e) { got = true; }
      rew.remove(); dis.remove(); fail.remove();
      lastInterstitial = Date.now();
      loadRewarded();
      return got;
    },
    interstitial: async function () {
      if (!(await ready)) return;
      if (Date.now() - lastInterstitial < MIN_GAP_MS) return;
      if (!iLoaded) { loadInterstitial(); return; }
      iLoaded = false;
      var dis = once('interstitialAdDismissed'), fail = once('interstitialAdFailedToShow');
      try {
        await AdMob.showInterstitial();
        await Promise.race([dis, fail, sleep(120000)]);
      } catch (e) {}
      dis.remove(); fail.remove();
      lastInterstitial = Date.now();
      loadInterstitial();
    }
  };
  window.Native.ads = ads;

  window.Native.share = async function (text) {
    try { await SharePl.share({ text: text }); return true; }
    catch (e) { var m = String((e && e.message) || e); return /cancel/i.test(m); }
  };
})();
