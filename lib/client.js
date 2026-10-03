window.__ModuleLoader__.load({id:"@very12345/dsh-skill-manager",factory:function(require){var module={exports:{}};var exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  Settings: () => Settings,
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);
var import_react = __toESM(require("react"), 1);
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime = require("react/jsx-runtime");
var BASE = "/plugins/very12345-skill-manager";
var call = async (data, signal) => {
  const response = await fetch(BASE, data ? { method: "POST", headers: { "Content-Type": "application/json", "x-dsh-skill-manager": "1" }, body: JSON.stringify(data), signal } : { signal });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error || "\u8BF7\u6C42\u5931\u8D25");
  return result.value;
};
var read = async (path, query) => {
  const response = await fetch(BASE + "/" + path + "?" + new URLSearchParams(query));
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error || "\u8BF7\u6C42\u5931\u8D25");
  return result.value;
};
var sourceLabel = (source) => source.kind === "github" ? source.repo : source.label || source.path || "\u672C\u5730\u6765\u6E90";
var sourceKey = (source) => JSON.stringify([source.kind, source.url || source.path, source.ref || "", source.subdir || ""]);
var icon = '<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 3.5h8a2 2 0 0 1 2 2v11H6a2 2 0 0 1-2-2v-11Z" stroke="currentColor" stroke-width="1.5"/><path d="M7 7h4M7 10h4M4 14.5h10M14 6h2v10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
function Icon() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { viewBox: "0 0 20 20", fill: "none", width: "20", height: "20", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 3.5h8a2 2 0 0 1 2 2v11H6a2 2 0 0 1-2-2v-11Z", stroke: "currentColor", strokeWidth: "1.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M7 7h4M7 10h4M4 14.5h10M14 6h2v10.5", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })
  ] });
}
var encode = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error("\u8BFB\u53D6\u6587\u4EF6\u5931\u8D25"));
  reader.onload = () => resolve(String(reader.result).split(",")[1]);
  reader.readAsDataURL(file);
});
function Confirm({ message, onConfirm, onClose, busy }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, headless: true, title: "\u786E\u8BA4\u64CD\u4F5C", onClose: () => {
    if (!busy) onClose();
  }, className: "dshp-page sm-dialog sm-confirm", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "\u786E\u8BA4\u64CD\u4F5C" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: message }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-actions sm-end", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", onClick: onClose, disabled: busy, children: "\u53D6\u6D88" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button dshp-primary", onClick: onConfirm, disabled: busy, children: "\u786E\u8BA4" })
    ] })
  ] });
}
function Install({ initial, onClose, onDone }) {
  const [kind, setKind] = (0, import_react.useState)("github"), [url, setUrl] = (0, import_react.useState)(""), [ref, setRef] = (0, import_react.useState)(""), [subdir, setSubdir] = (0, import_react.useState)(""), [local, setLocal] = (0, import_react.useState)(""), [upload, setUpload] = (0, import_react.useState)(null), [busy, setBusy] = (0, import_react.useState)(false), [error, setError] = (0, import_react.useState)(""), [plan, setPlan] = (0, import_react.useState)(initial || null), [decisions, setDecisions] = (0, import_react.useState)({}), [comparison, setComparison] = (0, import_react.useState)(null);
  const preparing = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    if (plan) {
      setDecisions(Object.fromEntries(plan.items.map((item) => [item.key, { key: item.key, action: plan.kind === "update" ? "update" : item.conflicts.length || item.diagnostics.length ? "skip" : "install", name: item.name, policies: {} }])));
    }
  }, [plan]);
  const patch = (key, value) => setDecisions((old) => ({ ...old, [key]: { ...old[key], ...value } }));
  const close = async () => {
    if (busy && !preparing.current) return;
    preparing.current?.abort();
    if (plan) await call({ action: "discard", token: plan.token }).catch(() => {
    });
    onClose();
  };
  const preview = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const controller = new AbortController();
    preparing.current = controller;
    try {
      const source = kind === "github" ? { kind, url, ref, subdir } : kind === "local" ? upload || { kind, path: local } : upload;
      if (!source) throw new Error("\u8BF7\u9009\u62E9 ZIP \u6216 Markdown \u6587\u4EF6");
      setPlan(await call({ action: "preview", source }, controller.signal));
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause.message);
    } finally {
      preparing.current = null;
      setBusy(false);
    }
  };
  const uploaded = async (files) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      if (files.length > 3e3) throw new Error("\u6587\u4EF6\u8FC7\u591A");
      let total = 0;
      for (const file of files) total += file.size;
      if (total > 24 * 1024 * 1024) throw new Error("\u4E0A\u4F20\u603B\u91CF\u4E0D\u80FD\u8D85\u8FC7 24 MiB");
      if (kind === "local") {
        const root = files[0]?.webkitRelativePath.split("/")[0];
        setUpload({ kind: "folder-upload", label: root, files: await Promise.all([...files].map(async (file) => ({ path: file.webkitRelativePath.split("/").slice(1).join("/"), data: await encode(file) }))) });
      } else {
        const file = files[0];
        setUpload({ kind: file.name.toLowerCase().endsWith(".md") ? "markdown" : "zip", label: file.name, data: await encode(file) });
      }
      setError("");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  };
  const commit = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await call({ action: "commit", token: plan.token, decisions: Object.values(decisions) });
      await onDone(result);
      onClose();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  };
  const blocked = !Object.values(decisions).some((item) => item.action !== "skip") || plan?.items.some((item) => decisions[item.key]?.action !== "skip" && item.conflicts.some((conflict) => plan.kind === "update" && !decisions[item.key]?.policies?.[conflict.relative]));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, headless: true, title: plan?.kind === "update" ? "\u66F4\u65B0\u6280\u80FD" : "\u5B89\u88C5\u6280\u80FD", onClose: () => void close(), className: "dshp-page sm-dialog", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "sm-dialog-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: plan ? plan.kind === "update" ? "\u66F4\u65B0\u9884\u89C8" : "\u5B89\u88C5\u9884\u89C8" : "\u6DFB\u52A0\u6280\u80FD\u6765\u6E90" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", onClick: () => void close(), disabled: busy && !preparing.current, "aria-label": "\u5173\u95ED\u5B89\u88C5\u7A97\u53E3", children: preparing.current ? "\u505C\u6B62\u8BFB\u53D6" : "\u5173\u95ED" })
    ] }),
    !plan ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { className: "sm-form", onSubmit: preview, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sm-source-tabs", role: "tablist", "aria-label": "\u6765\u6E90\u7C7B\u578B", children: [["github", "GitHub"], ["local", "\u672C\u5730\u6587\u4EF6\u5939"], ["upload", "ZIP / Markdown"]].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", role: "tab", "aria-selected": kind === id, onClick: () => {
        setKind(id);
        setUpload(null);
        setError("");
      }, children: label }, id)) }),
      kind === "github" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
          "\u4ED3\u5E93\u6216\u6280\u80FD\u76EE\u5F55\u94FE\u63A5",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { "aria-label": "GitHub \u4ED3\u5E93", value: url, onChange: (event) => setUrl(event.target.value), placeholder: "owner/repo \u6216 github.com/.../tree/...", required: true })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-columns", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
            "\u5206\u652F\u3001\u6807\u7B7E\u6216\u63D0\u4EA4",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { value: ref, onChange: (event) => setRef(event.target.value), placeholder: "\u7559\u7A7A\u4F7F\u7528\u9ED8\u8BA4\u5206\u652F" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
            "\u4ED3\u5E93\u5185\u76EE\u5F55",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { value: subdir, onChange: (event) => setSubdir(event.target.value), placeholder: "\u53EF\u9009\uFF0C\u4F8B\u5982 skills/docx" })
          ] })
        ] })
      ] }) : kind === "local" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
          "DSH \u6240\u5728\u7535\u8111\u7684\u6587\u4EF6\u5939\u8DEF\u5F84",
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { "aria-label": "\u672C\u5730\u6587\u4EF6\u5939\u8DEF\u5F84", value: local, onChange: (event) => {
            setLocal(event.target.value);
            setUpload(null);
          }, placeholder: "\u8F93\u5165\u5B8C\u6574\u76EE\u5F55\u8DEF\u5F84" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-actions", children: [
          globalThis.__DSH_DIRECTORY_PICKER__ && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", type: "button", onClick: async () => {
            try {
              const value = await globalThis.__DSH_DIRECTORY_PICKER__.pick();
              if (value) {
                setLocal(value);
                setUpload(null);
              }
            } catch (cause) {
              setError(cause.message);
            }
          }, children: "\u9009\u62E9\u6587\u4EF6\u5939" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "dshp-button sm-file", children: [
            "\u4E0A\u4F20\u672C\u673A\u6587\u4EF6\u5939",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "file", webkitdirectory: "", multiple: true, onChange: (event) => void uploaded(event.target.files) })
          ] })
        ] })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "sm-drop", children: [
        "\u9009\u62E9 ZIP \u6216 Markdown",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { "aria-label": "\u4E0A\u4F20\u6280\u80FD\u6587\u4EF6", type: "file", accept: ".zip,.md", onChange: (event) => void uploaded(event.target.files) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "\u4FDD\u7559\u6280\u80FD\u76EE\u5F55\u5185\u7684\u811A\u672C\u548C\u8D44\u6E90\uFF0C\u4E0D\u6267\u884C\u5B89\u88C5\u811A\u672C\u3002" })
      ] }),
      upload && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { role: "status", className: "dshp-help", children: [
        "\u5DF2\u9009\u62E9\uFF1A",
        upload.label
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-footnote", children: "\u5148\u8BFB\u53D6\u6765\u6E90\u5E76\u9884\u89C8\uFF0C\u786E\u8BA4\u540E\u624D\u5199\u5165 DSH \u7528\u6237\u6280\u80FD\u76EE\u5F55\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button dshp-primary", type: "submit", disabled: busy, children: busy ? "\u6B63\u5728\u8BFB\u53D6\u6765\u6E90\u2026" : "\u8BFB\u53D6\u5E76\u9884\u89C8" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "dshp-help sm-source-info", children: [
        sourceLabel(plan.source),
        plan.source.commit ? " \xB7 " + plan.source.commit.slice(0, 8) : ""
      ] }),
      plan.notes?.map((note) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-footnote", children: note }, note)),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sm-plan-list", children: plan.items.map((item) => {
        const choice = decisions[item.key];
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "sm-plan-item", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-plan-title", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: item.name || "\u683C\u5F0F\u6709\u8BEF\u7684\u6280\u80FD" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
              item.files,
              " \u4E2A\u6587\u4EF6 \xB7 ",
              Math.ceil(item.bytes / 1024),
              " KiB"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: item.description }),
          item.diagnostics.map((text) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "sm-error", children: text }, text)),
          item.warnings.map((text) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: text }, text)),
          plan.kind === "install" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-choice", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
              "\u5B89\u88C5\u65B9\u5F0F",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", { "aria-label": "\u5B89\u88C5\u65B9\u5F0F\uFF1A" + item.name, value: choice?.action || "skip", disabled: item.diagnostics.length > 0, onChange: (event) => patch(item.key, { action: event.target.value }), children: item.conflicts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "skip", children: "\u8DF3\u8FC7\u91CD\u540D\u6280\u80FD" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "replace", children: "\u66FF\u6362\u5E76\u4FDD\u7559\u56DE\u9000\u526F\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "rename", children: "\u6539\u540D\u5B89\u88C5" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "install", children: "\u5B89\u88C5" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "skip", children: "\u8DF3\u8FC7" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "rename", children: "\u6539\u540D\u5B89\u88C5" })
              ] }) })
            ] }),
            choice?.action === "rename" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
              "\u65B0\u6280\u80FD\u540D\u79F0",
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { "aria-label": "\u65B0\u6280\u80FD\u540D\u79F0\uFF1A" + item.name, value: choice.name, onChange: (event) => patch(item.key, { name: event.target.value }) })
            ] }),
            item.conflicts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "sm-error", children: [
              "\u5DF2\u5B58\u5728\uFF1A",
              item.conflicts.map((item2) => item2.relative).join("\u3001")
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-change-list", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: choice?.action === "update", onChange: (event) => patch(item.key, { action: event.target.checked ? "update" : "skip" }) }),
              " \u66F4\u65B0\u6B64\u6280\u80FD"
            ] }),
            !item.changes?.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: "\u6CA1\u6709\u6765\u6E90\u6587\u4EF6\u5DEE\u5F02\uFF0C\u672C\u5730\u4FEE\u6539\u4F1A\u4FDD\u7559\u3002" }),
            item.changes?.map((change) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-change", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "sm-link", onClick: async () => {
                try {
                  setComparison({ path: change.path, ...await read("comparison", { token: plan.token, key: item.key, file: change.path }) });
                } catch (cause) {
                  setError(cause.message);
                }
              }, children: change.path }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: change.kind === "added" ? "\u65B0\u589E" : change.kind === "removed" ? "\u79FB\u9664" : "\u4FEE\u6539" }),
              change.conflict && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { "aria-label": "\u51B2\u7A81\u5904\u7406\uFF1A" + change.path, value: choice?.policies?.[change.path] || "", onChange: (event) => patch(item.key, { policies: { ...choice.policies, [change.path]: event.target.value } }), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\u9009\u62E9\u51B2\u7A81\u5904\u7406" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "local", children: "\u4FDD\u7559\u672C\u5730\u4FEE\u6539" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "source", children: "\u4F7F\u7528\u6765\u6E90\u7248\u672C" })
              ] })
            ] }, change.path))
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { children: "\u67E5\u770B SKILL.md" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "sm-code", children: item.text })
          ] })
        ] }, item.key);
      }) }),
      comparison && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "sm-compare", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-plan-title", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: comparison.path }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", onClick: () => setComparison(null), children: "\u6536\u8D77\u5BF9\u7167" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-columns", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: "\u672C\u5730\u7248\u672C" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "sm-code", children: comparison.local ?? "\u6587\u4EF6\u4E0D\u5B58\u5728\u6216\u4E3A\u4E8C\u8FDB\u5236\u5185\u5BB9" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: "\u6765\u6E90\u7248\u672C" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "sm-code", children: comparison.source ?? "\u6587\u4EF6\u4E0D\u5B58\u5728\u6216\u4E3A\u4E8C\u8FDB\u5236\u5185\u5BB9" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-actions sm-end", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", disabled: busy, onClick: () => void close(), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button dshp-primary", disabled: busy || blocked, onClick: () => void commit(), children: busy ? "\u6B63\u5728\u5E94\u7528\u2026" : plan.kind === "update" ? "\u5E94\u7528\u66F4\u65B0" : "\u786E\u8BA4\u5B89\u88C5" })
      ] })
    ] }),
    error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "dshp-error", children: error })
  ] });
}
function Settings() {
  const [catalog, setCatalog] = (0, import_react.useState)(null), [error, setError] = (0, import_react.useState)(""), [notice, setNotice] = (0, import_react.useState)(""), [search, setSearch] = (0, import_react.useState)(""), [tab, setTab] = (0, import_react.useState)("installed"), [install, setInstall] = (0, import_react.useState)(false), [plan, setPlan] = (0, import_react.useState)(null), [busy, setBusy] = (0, import_react.useState)(false), [detail, setDetail] = (0, import_react.useState)(null), [confirmation, setConfirmation] = (0, import_react.useState)(null);
  const reload = async () => {
    try {
      setCatalog(await call());
      setError("");
    } catch (cause) {
      setError(cause.message);
    }
  };
  (0, import_react.useEffect)(() => {
    void reload();
    const timer = setInterval(() => void reload(), 1e4);
    return () => clearInterval(timer);
  }, []);
  const run = async (action, id, extra = {}) => {
    setBusy(true);
    setError("");
    try {
      const value = await call({ action, id, ...extra });
      await reload();
      return value;
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  };
  const entries = (catalog?.entries || []).filter((item) => (item.name + " " + item.description + " " + sourceLabel(item.source)).toLowerCase().includes(search.toLowerCase()));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dshp-page sm-page", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: "\r\n.dshp-page{--sp-text:var(--dsw-alias-label-primary,#20242c);--sp-muted:var(--dsw-alias-label-secondary,#69717f);--sp-border:var(--dsw-alias-border-l3,#e4e7ec);--sp-bg:var(--dsw-alias-bg-layer-2,#fff);--sp-soft:var(--dsw-alias-bg-layer-3,#f7f8fa);--sp-accent:#3d64df;color:var(--sp-text);width:100%;max-width:680px;padding:4px 0 24px;font-family:inherit;font-size:14px;line-height:1.5}\r\n.dshp-page *{box-sizing:border-box}.dshp-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px}.dshp-title{display:flex;align-items:center;gap:10px;min-width:0}.dshp-symbol{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid var(--sp-border);border-radius:10px;background:var(--sp-soft);font-size:20px}.dshp-page h2{font-size:18px;font-weight:600;line-height:1.5;letter-spacing:normal;margin:0}.dshp-subtitle{color:var(--sp-muted);font-size:13px;margin:4px 0 0}.dshp-status{display:inline-flex;align-items:center;gap:7px;color:var(--sp-muted);font-size:12px;white-space:nowrap;border:1px solid var(--sp-border);border-radius:20px;padding:4px 8px}.dshp-dot{width:6px;height:6px;flex:none;border-radius:50%;background:#969eab}.dshp-status[data-ok=true] .dshp-dot{background:#21936a}.dshp-status[data-warn=true] .dshp-dot{background:#c58c2e}\r\n.dshp-section{margin-top:18px}.dshp-heading{color:var(--sp-muted);font-weight:600;font-size:13px;margin:0 0 8px}.dshp-panel{background:var(--sp-bg);border:1px solid var(--sp-border);border-radius:10px;overflow:hidden}.dshp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px}.dshp-row+.dshp-row{border-top:1px solid var(--sp-border)}.dshp-label{font-weight:550;font-size:14px;margin:0}.dshp-help{font-size:12px;color:var(--sp-muted);line-height:1.55;margin:3px 0 0}.dshp-page button,.dshp-page input,.dshp-page select{font:inherit}.dshp-page button{cursor:pointer}.dshp-page button:disabled{cursor:default;opacity:.45}.dshp-page button:focus-visible,.dshp-page input:focus-visible,.dshp-page select:focus-visible{outline:3px solid #8ba9ff;outline-offset:3px}.dshp-switch{position:relative;flex:none;width:40px;height:24px;border:0;border-radius:20px;padding:3px;background:#a0a7b2}.dshp-switch[aria-checked=true]{background:var(--sp-accent)}.dshp-knob{display:block;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0002;transform:translateX(0);transition:transform .15s}.dshp-switch[aria-checked=true] .dshp-knob{transform:translateX(16px)}\r\n.dshp-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;border:1px solid var(--sp-border);background:var(--sp-bg);color:var(--sp-text);border-radius:7px;padding:6px 10px;font-size:12px!important}.dshp-button:hover{background:var(--sp-soft)}.dshp-primary{background:var(--sp-accent)!important;border-color:var(--sp-accent)!important;color:white!important}.dshp-danger{color:var(--dsw-alias-label-error,#c73f38)}.dshp-footnote{color:var(--sp-muted);font-size:12px;line-height:1.55;margin:8px 2px 0}.dshp-error{color:var(--dsw-alias-label-error,#c73f38);background:var(--sp-soft);border:1px solid var(--sp-border);padding:12px 14px;border-radius:8px;font-size:12px;margin-top:14px}.dshp-footer{font-size:11px;color:var(--sp-muted);margin-top:14px}.dshp-empty{font-size:12px;color:var(--sp-muted);padding:14px 16px}.dshp-option{width:100%;display:flex;align-items:center;gap:10px;text-align:left;padding:10px 12px;border:1px solid transparent;background:transparent;color:var(--sp-text);border-radius:8px}.dshp-option[aria-checked=true]{background:var(--sp-soft);border-color:var(--sp-border)}.dshp-option-copy{flex:1}.dshp-radio{width:16px;height:16px;border:1.5px solid #9ca5b3;border-radius:50%;display:grid;place-items:center;flex:none}.dshp-option[aria-checked=true] .dshp-radio{border-color:var(--sp-accent)}.dshp-option[aria-checked=true] .dshp-radio:after{content:'';width:8px;height:8px;border-radius:50%;background:var(--sp-accent)}.dshp-options{padding:6px}.dshp-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.dshp-tags{display:flex;gap:7px;flex-wrap:wrap}.dshp-tag{font-size:12px;color:var(--sp-muted);background:var(--sp-soft);border:1px solid var(--sp-border);padding:3px 8px;border-radius:6px}.dshp-form{padding:14px 16px;border-top:1px solid var(--sp-border);display:grid;gap:10px}.dshp-page input:not([type=checkbox]),.dshp-page select{min-height:32px;border:1px solid var(--sp-border)!important;border-radius:7px!important;background:var(--sp-bg)!important;color:var(--sp-text)!important;padding:6px 9px!important;font:inherit!important}.dshp-page input[type=checkbox]{accent-color:var(--sp-accent);width:15px;height:15px;flex:none}.dshp-disclosure{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;background:transparent;border:0;color:var(--sp-text);padding:12px 16px;font-size:14px;font-weight:550}.dshp-disclosure span:last-child{color:var(--sp-muted)}.dshp-user{padding:10px 16px}.dshp-user+.dshp-user{border-top:1px solid var(--sp-border)}.dshp-user summary{cursor:pointer;list-style:none}.dshp-user summary::-webkit-details-marker{display:none}.dshp-user summary:after{content:'\u203A';float:right;color:var(--sp-muted)}.dshp-user[open] summary:after{content:'\u2304'}.dshp-user-meta{color:var(--sp-muted);font-size:12px;overflow-wrap:anywhere;margin-top:6px}\r\n@media(max-width:520px){.dshp-page h2{font-size:18px}.dshp-header{align-items:flex-start;gap:12px;margin-bottom:18px}.dshp-subtitle{max-width:220px;margin:4px 0 0}.dshp-symbol{width:36px;height:36px;border-radius:10px}.dshp-row,.dshp-form,.dshp-disclosure{padding:12px}.dshp-row{gap:12px;padding:12px 16px}.dshp-status{font-size:11px;padding:4px 8px}}\r\n@media(prefers-reduced-motion:reduce){.dshp-knob{transition:none}}\r\n.sm-page{max-width:960px}.sm-tabs,.sm-source-tabs{display:flex;gap:6px;border-bottom:1px solid var(--sp-border);margin:0 0 16px;padding-bottom:8px}.sm-tabs button,.sm-source-tabs button{border:0;background:transparent;color:var(--sp-muted);padding:7px 10px;border-radius:7px;font:inherit;font-size:13px}.sm-tabs button[aria-selected=true],.sm-source-tabs button[aria-selected=true]{background:var(--sp-soft);color:var(--sp-text);font-weight:600}.sm-search{width:100%;margin-bottom:12px}.sm-skill{align-items:flex-start}.sm-skill-copy{min-width:0;flex:1}.sm-title{border:0;background:transparent;color:var(--sp-text);padding:0;font-weight:600!important;text-align:left;font-size:14px!important}.sm-title:hover{text-decoration:underline}.sm-meta{display:flex;gap:6px;flex-wrap:wrap;color:var(--sp-muted);font-size:11px;margin-top:6px}.sm-meta span{background:var(--sp-soft);padding:2px 6px;border-radius:4px}.sm-local{color:#ab761f}.sm-error{font-size:12px;color:#c73f38;margin:6px 0}.sm-path{overflow-wrap:anywhere}.sm-shade{position:fixed;inset:0;z-index:1200;display:grid;place-items:center;background:#0005;padding:18px;backdrop-filter:blur(3px)}.sm-dialog{width:min(860px,100%);max-height:calc(100dvh - 36px);overflow:auto;padding:20px;border-radius:14px;border:1px solid var(--sp-border);background:var(--sp-bg);box-shadow:0 16px 60px #0003}.sm-confirm{width:min(440px,100%)}.sm-dialog h3{margin:0;font-size:16px;font-weight:600}.sm-dialog-header,.sm-plan-title{display:flex;align-items:center;justify-content:space-between;gap:12px}.sm-dialog-header{margin-bottom:16px}.sm-form{display:grid;gap:14px}.sm-form label,.sm-choice label{display:grid;gap:6px;font-size:12px;color:var(--sp-muted)}.sm-columns{display:grid;grid-template-columns:1fr 1fr;gap:14px;min-width:0}.sm-columns>div,.sm-columns>pre{min-width:0}.sm-form input{width:100%}.sm-file{position:relative;overflow:hidden;cursor:pointer}.sm-file input{position:absolute;inset:0;opacity:0;cursor:pointer}.sm-drop{border:1px dashed var(--sp-border);padding:24px;background:var(--sp-soft);border-radius:10px}.sm-drop small{font-size:12px}.sm-plan-list{display:grid;gap:12px;margin:12px 0}.sm-plan-item{border:1px solid var(--sp-border);border-radius:10px;padding:14px}.sm-plan-title{font-size:13px}.sm-plan-title>span{color:var(--sp-muted);font-size:12px;white-space:nowrap}.sm-choice{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-top:12px}.sm-code{white-space:pre-wrap;overflow-wrap:anywhere;max-height:340px;overflow:auto;background:var(--sp-soft);border:1px solid var(--sp-border);padding:12px;border-radius:8px;font:12px/1.6 Consolas,monospace;color:var(--sp-text)}.sm-plan-item summary{font-size:12px;cursor:pointer;margin-top:10px}.sm-change-list{margin-top:10px}.sm-change{display:flex;align-items:center;gap:10px;padding:6px 0;font-size:12px}.sm-change>span{color:var(--sp-muted)}.sm-link{background:none;border:0;color:var(--sp-accent);text-align:left;padding:0;overflow-wrap:anywhere;min-width:0}.sm-change select{margin-left:auto;max-width:200px;font-size:12px}.sm-end{justify-content:flex-end;margin-top:16px}.sm-file-name{font:12px/1.5 Consolas,monospace;overflow-wrap:anywhere;border-bottom:1px solid var(--sp-border);padding:6px 0;margin:0}.sm-file-name small{float:right;color:var(--sp-muted)}.sm-compare h4{font-size:12px;margin:10px 0}.sm-source-info{overflow-wrap:anywhere}@media(max-width:600px){.sm-skill{flex-direction:column}.sm-columns{grid-template-columns:1fr}.sm-dialog{padding:14px}.sm-shade{padding:10px}.sm-plan-title{align-items:flex-start;flex-wrap:wrap}.sm-tabs button{padding:7px;font-size:12px}.sm-change{flex-wrap:wrap}.sm-change select{margin-left:0}.sm-header .dshp-actions{flex-wrap:wrap}}\n\n.sm-dialog.sm-dialog{width:min(860px,calc(100vw - 32px));max-width:860px;height:auto;padding:20px}.sm-dialog.sm-confirm{width:min(440px,calc(100vw - 32px))}\n\n.sm-meta span{max-width:100%;overflow-wrap:anywhere}\n" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "dshp-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dshp-symbol", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {}) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "\u6280\u80FD\u7BA1\u7406" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-subtitle", children: "\u5B89\u88C5\u3001\u66F4\u65B0\u4E0E\u56DE\u9000\uFF0C\u6765\u6E90\u548C\u672C\u5730\u4FEE\u6539\u90FD\u80FD\u770B\u6E05\u3002" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", onClick: () => void reload(), children: "\u5237\u65B0" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button dshp-primary", onClick: () => {
          setPlan(null);
          setInstall(true);
        }, children: "\u5B89\u88C5\u6280\u80FD" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "sm-tabs", role: "tablist", "aria-label": "\u6280\u80FD\u7BA1\u7406\u89C6\u56FE", children: [["installed", "\u7BA1\u7406\u7684\u6280\u80FD"], ["existing", "\u5DF2\u6709\u6280\u80FD"], ["history", "\u5386\u53F2\u4E0E\u56DE\u9000"]].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { role: "tab", "aria-selected": tab === id, onClick: () => setTab(id), children: [
      label,
      id === "installed" && catalog ? " \xB7 " + catalog.entries.length : ""
    ] }, id)) }),
    tab !== "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "sm-search", "aria-label": "\u641C\u7D22\u6280\u80FD", placeholder: "\u641C\u7D22\u540D\u79F0\u3001\u63CF\u8FF0\u6216\u6765\u6E90", value: search, onChange: (event) => setSearch(event.target.value) }),
    notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-footnote", role: "status", children: notice }),
    error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "dshp-error", children: error }),
    tab === "installed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-panel", children: [
      !entries.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-empty", children: "\u8FD8\u6CA1\u6709\u7BA1\u7406\u7684\u6280\u80FD\u3002\u4ECE GitHub\u3001\u672C\u5730\u6587\u4EF6\u5939\u6216\u538B\u7F29\u5305\u5BFC\u5165\u3002" }),
      entries.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", { className: "dshp-row sm-skill", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-skill-copy", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "sm-title", onClick: async () => {
            try {
              setDetail(await read("detail", { id: item.id }));
            } catch (cause) {
              setError(cause.message);
            }
          }, children: item.actualName }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: item.description }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-meta", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sourceLabel(item.source) }),
            item.source.commit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.source.commit.slice(0, 8) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.enabled ? item.hostVisible ? "\u5BBF\u4E3B\u5DF2\u53D1\u73B0" : "\u5DF2\u5199\u5165\u76EE\u5F55" : "\u5DF2\u505C\u7528" }),
            item.invocation?.model === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.invocation.user ? "\u4EC5\u624B\u52A8\u8C03\u7528" : "\u672A\u5F00\u653E\u8C03\u7528" }),
            item.invocation?.user === false && item.invocation.model && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u4EC5\u6A21\u578B\u8C03\u7528" }),
            item.modified && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "sm-local", children: "\u6709\u672C\u5730\u4FEE\u6539" })
          ] }),
          item.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "sm-error", children: item.error })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-switch", role: "switch", "aria-label": "\u542F\u7528 " + item.name, "aria-checked": item.enabled, disabled: busy, onClick: () => void run("toggle", item.id, { enabled: !item.enabled }), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dshp-knob" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", disabled: busy, onClick: async () => {
            const value = await run("preview-update", item.id);
            if (value) {
              setPlan(value);
              setInstall(true);
            }
          }, children: "\u68C0\u67E5\u66F4\u65B0" }),
          (item.source.path || item.source.kind === "github") && catalog.entries.filter((other) => sourceKey(other.source) === sourceKey(item.source)).length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", disabled: busy, onClick: async () => {
            const value = await run("preview-update", item.id, { scope: "source" });
            if (value) {
              setPlan(value);
              setInstall(true);
            }
          }, children: "\u540C\u6E90\u66F4\u65B0" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { className: "dshp-button", href: BASE + "/export?" + new URLSearchParams({ id: item.id }), children: "\u5BFC\u51FA" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button dshp-danger", disabled: busy, onClick: () => setConfirmation({ message: "\u79FB\u9664 " + item.name + "\uFF1F\u6280\u80FD\u76EE\u5F55\u5C06\u4FDD\u7559\u56DE\u9000\u526F\u672C\u3002", action: () => run("remove", item.id) }), children: "\u79FB\u9664" })
        ] })
      ] }, item.id))
    ] }) : tab === "existing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-panel", children: [
      [...catalog?.unmanaged || [], ...catalog?.native || []].filter((item) => (item.name + " " + (item.description || "")).toLowerCase().includes(search.toLowerCase())).map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-label", children: item.name }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: item.description || item.error }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help sm-path", children: item.path || item.source })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dshp-tag", children: item.source === "bundled" ? "\u7CFB\u7EDF\u6280\u80FD" : "\u5DF2\u6709\u6280\u80FD \xB7 \u4EC5\u67E5\u770B" })
      ] }, index)),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-empty", children: "\u5DF2\u6709\u6587\u4EF6\u4E0D\u4F1A\u81EA\u52A8\u63A5\u7BA1\uFF1B\u672C\u63D2\u4EF6\u53EA\u4FEE\u6539\u5DF2\u786E\u8BA4\u5BFC\u5165\u7684\u6280\u80FD\u3002" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-panel", children: [
      !catalog?.operations.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-empty", children: "\u5B89\u88C5\u3001\u66F4\u65B0\u548C\u79FB\u9664\u540E\u7684\u8BB0\u5F55\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" }),
      catalog?.operations.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dshp-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "dshp-label", children: [
            { install: "\u5B89\u88C5", update: "\u66F4\u65B0", remove: "\u79FB\u9664", toggle: "\u542F\u505C", undo: "\u56DE\u9000" }[item.kind],
            " \xB7 ",
            item.label
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: new Date(item.at).toLocaleString() })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", disabled: busy || item.undone, onClick: () => setConfirmation({ message: "\u56DE\u9000\u8FD9\u6B21\u64CD\u4F5C\uFF1F\u5982\u679C\u4E4B\u540E\u7684\u6587\u4EF6\u6709\u65B0\u4FEE\u6539\uFF0C\u5C06\u5148\u62D2\u7EDD\u56DE\u9000\u4EE5\u4FDD\u7559\u73B0\u573A\u3002", action: () => run("undo", item.id) }), children: item.undone ? "\u5DF2\u56DE\u9000" : "\u56DE\u9000" })
      ] }, item.id))
    ] }),
    catalog?.hostError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "dshp-footnote", role: "status", children: [
      "\u5BBF\u4E3B\u76EE\u5F55\u6682\u4E0D\u53EF\u8BFB\uFF1A",
      catalog.hostError
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "dshp-footnote sm-path", children: [
      "\u6280\u80FD\u76EE\u5F55\uFF1A",
      catalog?.skillRoot || "\u6B63\u5728\u8BFB\u53D6\u2026"
    ] }),
    install && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Install, { initial: plan, onClose: () => {
      setInstall(false);
      setPlan(null);
    }, onDone: async (result) => {
      setNotice("\u5DF2\u5E94\u7528\uFF1A" + result.installed.join("\u3001"));
      await reload();
    } }),
    confirmation && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Confirm, { message: confirmation.message, busy, onClose: () => setConfirmation(null), onConfirm: async () => {
      await confirmation.action();
      setConfirmation(null);
    } }),
    detail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, headless: true, title: "\u6280\u80FD\u8BE6\u60C5", onClose: () => setDetail(null), className: "dshp-page sm-dialog", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "sm-dialog-header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: detail.record.name }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "dshp-button", onClick: () => setDetail(null), children: "\u5173\u95ED" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dshp-help", children: sourceLabel(detail.record.source) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sm-columns", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "sm-code", children: detail.text }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: "\u5B8C\u6574\u76EE\u5F55" }),
          detail.files.map((file) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "sm-file-name", children: [
            file.name,
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
              Math.ceil(file.size / 1024),
              " KiB"
            ] })
          ] }, file.name))
        ] })
      ] })
    ] })
  ] });
}
var name = "very12345-skill-manager-client";
var inject = ["slots"];
function apply(ctx) {
  ctx.slots.inject("settings.section", () => ctx.slots.register({ name: "settings.section", id: "very12345-skill-manager", label: "\u6280\u80FD\u7BA1\u7406", order: 50 }, Settings));
  if (typeof ctx.effect === "function" && globalThis.document && globalThis.MutationObserver) ctx.effect(() => {
    const style = document.createElement("style"), attribute = "data-dsh-skill-manager-icon";
    style.textContent = '[data-shortcut-modal="settings"] nav button[' + attribute + ']>svg{display:none!important}[data-shortcut-modal="settings"] nav button[' + attribute + ']::before{content:"";width:16px;height:16px;flex:none;background:currentColor;mask:url("data:image/svg+xml,' + encodeURIComponent(icon) + '") center/contain no-repeat}';
    document.head.append(style);
    const marked = /* @__PURE__ */ new Set();
    const paint = () => {
      for (const button of document.querySelectorAll('[data-shortcut-modal="settings"] nav button')) if (button.textContent.trim() === "\u6280\u80FD\u7BA1\u7406") {
        button.setAttribute(attribute, "1");
        marked.add(button);
      }
    };
    const observer = new MutationObserver(paint);
    observer.observe(document.body, { childList: true, subtree: true });
    paint();
    return () => {
      observer.disconnect();
      style.remove();
      for (const button of marked) button.removeAttribute(attribute);
    };
  });
}

return module.exports;}});
