(function () {
  var UNITS = {
    banner300x250: {
      key: '7e4b11434949d7518642d25add10d0a0',
      width: 300,
      height: 250,
      scriptUrl: 'https://czernik.org/22/7e4b11434949d7518642d25add10d0a0',
    },
    banner728x90: {
      key: 'c88df9f00bbdee55b709d35c2312f74b',
      width: 728,
      height: 90,
      scriptUrl: 'https://czernik.org/22/c88df9f00bbdee55b709d35c2312f74b',
    },
    banner468x60: {
      key: '1529312ec454deaa336240773152e309',
      width: 468,
      height: 60,
      scriptUrl: 'https://czernik.org/22/1529312ec454deaa336240773152e309',
    },
    banner320x50: {
      key: '84186b1151060fbf91be867c277ad859',
      width: 320,
      height: 50,
      scriptUrl: 'https://czernik.org/22/84186b1151060fbf91be867c277ad859',
    },
    banner160x300: {
      key: '595243afb535fa51d9d0c6f8f08472f2',
      width: 160,
      height: 300,
      scriptUrl: 'https://czernik.org/22/595243afb535fa51d9d0c6f8f08472f2',
    },
    banner160x600: {
      key: 'f9538c4e7d44e500d43d61d9abefb97b',
      width: 160,
      height: 600,
      scriptUrl: 'https://czernik.org/22/f9538c4e7d44e500d43d61d9abefb97b',
    },
  };

  var params = new URLSearchParams(window.location.search || '');
  var unitName = params.get('unit') || '';
  var unit = Object.prototype.hasOwnProperty.call(UNITS, unitName) ? UNITS[unitName] : null;
  var settled = false;

  function reportStatus(status) {
    if (settled) return;
    settled = true;
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          {
            type: 'predictpro:ad-frame-status',
            unit: unitName,
            status: status,
            height: unit ? unit.height : 0,
            width: unit ? unit.width : 0,
          },
          '*'
        );
      }
    } catch (e) {
      // ignore cross-origin postMessage restrictions
    }
  }

  if (!unit) {
    reportStatus('unfilled');
    return;
  }

  var slot = document.getElementById('ad-slot');

  function hardenNodes() {
    var anchors = document.querySelectorAll('a');
    for (var i = 0; i < anchors.length; i++) {
      anchors[i].setAttribute('target', '_blank');
      anchors[i].setAttribute('rel', 'noopener noreferrer sponsored');
    }
  }

  function hasRenderedCreative() {
    if (!slot) return false;
    return (
      slot.querySelector('iframe, img, a, ins, div, object, canvas') !== null ||
      document.body.querySelectorAll('iframe, img, ins').length > 0
    );
  }

  var observer = null;
  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(function () {
      hardenNodes();
      if (hasRenderedCreative()) {
        observer.disconnect();
        reportStatus('filled');
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener('load', function () {
    hardenNodes();
    if (hasRenderedCreative()) {
      if (observer) observer.disconnect();
      reportStatus('filled');
      return;
    }
    window.setTimeout(function () {
      hardenNodes();
      if (observer) observer.disconnect();
      reportStatus(hasRenderedCreative() ? 'filled' : 'unfilled');
    }, 2500);
  });

  window.setTimeout(function () {
    hardenNodes();
    if (observer) observer.disconnect();
    reportStatus(hasRenderedCreative() ? 'filled' : 'unfilled');
  }, 10500);

  window.atOptions = {
    key: unit.key,
    format: 'iframe',
    height: unit.height,
    width: unit.width,
    params: {},
  };

  // Classic synchronous parser-time load so Adsterra document.write() runs natively
  document.write(
    '<scr' +
      'ipt data-cfasync="false" src="' +
      unit.scriptUrl +
      '"></scr' +
      'ipt>'
  );
})();
