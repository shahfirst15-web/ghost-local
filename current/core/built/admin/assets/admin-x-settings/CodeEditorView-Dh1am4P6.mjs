import { f as N, l as z, d as H, b as m, o as L, A as B, g, n as I, j as r, cI as M, H as O, m as V } from "./index-SxxA3jSX.mjs";
const A = [
  "[&_.cm-editor]:bg-transparent",
  "[&_.cm-editor]:border-transparent",
  "[&_.cm-scroller]:font-mono",
  "[&_.cm-scroller]:border-transparent",
  "[&_.cm-activeLine]:bg-transparent",
  "[&_.cm-activeLineGutter]:bg-transparent",
  "[&_.cm-gutters]:bg-grey-75 dark:[&_.cm-gutters]:bg-grey-950",
  "[&_.cm-gutters]:text-grey-600 dark:[&_.cm-gutters]:text-grey-500",
  "[&_.cm-gutters]:border-grey-500 dark:[&_.cm-gutters]:border-grey-800",
  "[&_.cm-cursor]:border-grey-900 dark:[&_.cm-cursor]:border-grey-75",
  "dark:[&_.cm-tooltip-autocomplete.cm-tooltip_ul_li:not([aria-selected])]:bg-grey-975"
].join(" "), P = N(function({
  title: t,
  value: b,
  height: s = "200px",
  error: o,
  hint: a,
  clearBg: f = !0,
  extensions: c,
  onChange: x,
  onFocus: n,
  onBlur: l,
  className: p,
  ..._
}, y) {
  const v = z(), d = H(null), [h, j] = m(100), [u, w] = L.useState(null), [R, k] = m({
    crosshairCursor: !1
  }), { setFocusState: i } = B(), C = (e) => {
    n == null || n(e), i(!0);
  }, E = (e) => {
    l == null || l(e), i(!1);
  };
  g(() => {
    Promise.all(c).then(w), k((e) => ({ setup: e, searchKeymap: !1 }));
  }, [c]), g(() => {
    const e = new ResizeObserver(([S]) => {
      j(S.contentRect.width);
    });
    return e.observe(d.current), () => e.disconnect();
  }, []);
  const F = I(
    "peer order-2 w-full max-w-full overflow-hidden rounded-sm border",
    f ? "bg-transparent" : "bg-grey-75",
    o ? "border-red" : "border-grey-500 dark:border-grey-800",
    t && "mt-2",
    s === "full" && "h-full",
    A,
    p
  );
  return /* @__PURE__ */ r.jsxs(r.Fragment, { children: [
    /* @__PURE__ */ r.jsx("div", { ref: d }),
    u && /* @__PURE__ */ r.jsxs("div", { className: s === "full" ? "h-full" : "", style: { width: h }, children: [
      /* @__PURE__ */ r.jsx(
        M,
        {
          ref: y,
          basicSetup: R,
          className: F,
          extensions: u,
          height: s === "full" ? "100%" : s,
          value: b,
          onBlur: E,
          onChange: x,
          onFocus: C,
          ..._
        }
      ),
      t && /* @__PURE__ */ r.jsx(O, { className: "order-1 !text-grey-700 peer-focus:!text-black", htmlFor: v, useLabelTag: !0, children: t }),
      a && /* @__PURE__ */ r.jsx(V, { className: "order-3", color: o ? "red" : "", children: a })
    ] })
  ] });
});
export {
  P as default
};
//# sourceMappingURL=CodeEditorView-Dh1am4P6.mjs.map
