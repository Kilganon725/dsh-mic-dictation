window.__ModuleLoader__.load({
  id: "dsh-mic-dictation",
  factory: function (require) {
    "use strict";
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    var inject = [];

    function apply(ctx) {
      if (typeof window === "undefined" || typeof document === "undefined") return;
      if (window.__dshMicDictationInstalled) return;
      window.__dshMicDictationInstalled = true;

      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        console.warn("[dsh-mic-dictation] SpeechRecognition is not supported by this browser.");
        return;
      }

      var style = document.createElement("style");
      style.dataset.plugin = "dsh-mic-dictation";
      style.dataset.pluginCss = "dsh-mic-dictation/client.css";
      style.textContent = [
        ".dsh-mic-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;padding:0;margin:0;}",
        ".dsh-mic-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,0.06));}",
        ".dsh-mic-btn.listening{color:#ef4444;background:rgba(239,68,68,0.12);}",
        ".dsh-mic-btn.listening svg{animation:dsh-mic-pulse 1.2s ease-in-out infinite;}",
        "@keyframes dsh-mic-pulse{0%,100%{opacity:1;}50%{opacity:0.45;}}"
      ].join("");
      document.head.appendChild(style);

      var button = document.createElement("button");
      button.type = "button";
      button.id = "dsh-mic-dictation-btn";
      button.className = "dsh-mic-btn";
      button.setAttribute("aria-label", "语音输入");
      button.title = "语音输入";
      button.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
        '<rect x="6" y="1.5" width="4" height="9" rx="2" stroke="currentColor" stroke-width="1.3"/>' +
        '<path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12.5V15M5.5 15h5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>' +
        "</svg>";

      var recognition = null;
      var listening = false;
      var scheduled = false;
      var syncTimer = 0;

      function findAccessButton() {
        var cards = document.querySelectorAll("[data-composer-card]");
        for (var i = 0; i < cards.length; i++) {
          var btn = cards[i].querySelector(
            'button[aria-label^="Access mode"], button[aria-label^="访问模式"]'
          );
          if (btn) return btn;
        }
        return null;
      }

      function scheduleSync() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(function () {
          scheduled = false;
          syncPlacement();
        });
      }

      function syncPlacement() {
        var target = findAccessButton();
        if (!target) {
          if (button.isConnected) button.remove();
          return;
        }
        var parent = target.parentElement;
        if (!parent) return;
        if (button.parentElement !== parent || button.nextElementSibling !== target) {
          target.insertAdjacentElement("beforebegin", button);
        }
      }

      function setListening(on) {
        button.classList.toggle("listening", on);
        button.title = on ? "正在聆听，点击停止" : "语音输入";
      }

      function setNativeValue(el, value) {
        var proto = el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
        var desc = Object.getOwnPropertyDescriptor(proto, "value");
        if (desc && desc.set) desc.set.call(el, value);
        else el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }

      function appendTranscript(text) {
        var clean = String(text || "").trim();
        if (!clean) return;
        var card = button.closest("[data-composer-card]");
        var textarea = card ? card.querySelector("textarea") : null;
        if (!textarea) return;

        var start = textarea.selectionStart != null
          ? textarea.selectionStart
          : textarea.value.length;
        var end = textarea.selectionEnd != null ? textarea.selectionEnd : start;
        var next = textarea.value.slice(0, start) + clean + textarea.value.slice(end);
        setNativeValue(textarea, next);

        var caret = start + clean.length;
        try { textarea.setSelectionRange(caret, caret); } catch (_) {}
        try { textarea.focus({ preventScroll: true }); } catch (_) { textarea.focus(); }
      }

      function stop() {
        listening = false;
        setListening(false);
        if (recognition) {
          try { recognition.stop(); } catch (_) {}
        }
      }

      function start() {
        if (listening) return;
        var rec = new SR();
        rec.lang = "zh-CN";
        rec.continuous = true;
        rec.interimResults = true;
        recognition = rec;
        listening = true;
        setListening(true);

        rec.onresult = function (event) {
          var interim = "";
          for (var i = event.resultIndex; i < event.results.length; i++) {
            var result = event.results[i];
            if (result.isFinal) {
              appendTranscript(result[0].transcript);
            } else {
              interim += result[0].transcript;
            }
          }
          if (interim) button.title = interim;
        };

        rec.onerror = function (event) {
          console.warn("[dsh-mic-dictation] recognition error:", event.error, event.message || "");
          if (event.error === "not-allowed" || event.error === "service-not-allowed") {
            listening = false;
            setListening(false);
            button.title = "麦克风权限被拒绝，请在浏览器地址栏允许麦克风";
          } else if (event.error === "audio-capture") {
            listening = false;
            setListening(false);
            button.title = "未检测到麦克风设备";
          } else if (event.error === "no-speech") {
            button.title = "没有听到语音，请再试一次";
          } else if (event.error === "network") {
            listening = false;
            setListening(false);
            button.title = "网络错误，语音识别不可用";
          } else if (event.error === "aborted") {
            // 主动停止或页面切换，交给 onend 处理。
          } else {
            listening = false;
            setListening(false);
            button.title = "语音识别错误：" + event.error;
          }
        };

        rec.onend = function () {
          if (listening) {
            try {
              rec.start();
            } catch (err) {
              listening = false;
              setListening(false);
              button.title = "语音识别已结束";
            }
          } else {
            setListening(false);
            var keep = button.title.indexOf("麦克风权限") === 0
              || button.title.indexOf("网络") === 0
              || button.title.indexOf("未检测到") === 0
              || button.title.indexOf("语音识别错误") === 0
              || button.title.indexOf("没有听到") === 0;
            if (!keep) button.title = "语音输入";
          }
        };

        try {
          rec.start();
        } catch (err) {
          listening = false;
          setListening(false);
          button.title = "无法启动语音识别：" + err.message;
        }
      }

      button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (listening) stop();
        else start();
      });

      var observer = new MutationObserver(function () { scheduleSync(); });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      syncTimer = window.setInterval(syncPlacement, 1000);
      scheduleSync();

      ctx.effect(function () {
        return function () {
          observer.disconnect();
          window.clearInterval(syncTimer);
          if (recognition) {
            try { recognition.abort(); } catch (_) {}
          }
          if (button.isConnected) button.remove();
          if (style.isConnected) style.remove();
          window.__dshMicDictationInstalled = false;
        };
      }, "dsh-mic-dictation: DOM controller");
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  }
});
//# sourceMappingURL=client.js.map
