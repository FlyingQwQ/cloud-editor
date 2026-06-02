(function(){"use strict";const h=new Set(["area","base","br","col","embed","hr","img","input","keygen","link","meta","param","source","track","wbr"]),O=new Set(["script","style","textarea","title","xmp","noscript"]),r={DATA:0,TAG_OPEN:1,TAG_OPEN_BANG:2,TAG_OPEN_BANG_HYPHEN:3,COMMENT:4,COMMENT_END:5,COMMENT_END_BANG:6,TAG_CLOSE:7,TAG_NAME:8,BEFORE_ATTR:9,ATTR_NAME:10,ATTR_VALUE_START:11,ATTR_VALUE_DQ:12,ATTR_VALUE_SQ:13,ATTR_VALUE_UQ:14,SELF_CLOSE:15,DONE:16};function R(n){return n>="a"&&n<="z"||n>="A"&&n<="Z"||n>="0"&&n<="9"||n==="-"||n==="_"||n==="."}function p(n){return n===" "||n==="	"||n===`
`||n==="\r"||n==="\f"}function S(n,a){if(a<0||a>=n.length||n[a]!=="<")return null;let e=r.TAG_OPEN,l="",o=!1,f=!1,T=a,u=-1,t=a+1;for(;t<=n.length&&e!==r.DONE;){const s=n[t]||"";switch(e){case r.TAG_OPEN:if(s==="/")o=!0,e=r.TAG_CLOSE,t++;else if(R(s))u=t,l+=s,e=r.TAG_NAME,t++;else if(s==="!")e=r.TAG_OPEN_BANG,t++;else return null;break;case r.TAG_OPEN_BANG:if(s==="-")e=r.TAG_OPEN_BANG_HYPHEN,t++;else return s==="["?w(n,t):I(n,T,t);break;case r.TAG_OPEN_BANG_HYPHEN:return s==="-"?b(n,T,t+1):null;case r.TAG_CLOSE:if(R(s))u=t,l+=s,e=r.TAG_NAME,t++;else return null;break;case r.TAG_NAME:R(s)?(l+=s,t++):p(s)?(e=r.BEFORE_ATTR,t++):s===">"?(t++,e=r.DONE):s==="/"?(e=r.SELF_CLOSE,t++):(e=r.BEFORE_ATTR,t++);break;case r.BEFORE_ATTR:s===">"?(t++,e=r.DONE):s==="/"?(e=r.SELF_CLOSE,t++):s==='"'||s==="'"?(e=s==='"'?r.ATTR_VALUE_DQ:r.ATTR_VALUE_SQ,t++):s==="="?(e=r.ATTR_VALUE_START,t++):(p(s)||(e=r.ATTR_NAME),t++);break;case r.ATTR_NAME:s==="="?(e=r.ATTR_VALUE_START,t++):s===">"?(t++,e=r.DONE):s==="/"?(e=r.SELF_CLOSE,t++):(p(s)&&(e=r.BEFORE_ATTR),t++);break;case r.ATTR_VALUE_START:s==='"'?(e=r.ATTR_VALUE_DQ,t++):s==="'"?(e=r.ATTR_VALUE_SQ,t++):(p(s)||(e=r.ATTR_VALUE_UQ),t++);break;case r.ATTR_VALUE_DQ:s==='"'&&(e=r.BEFORE_ATTR),t++;break;case r.ATTR_VALUE_SQ:s==="'"&&(e=r.BEFORE_ATTR),t++;break;case r.ATTR_VALUE_UQ:s===">"?(t++,e=r.DONE):(p(s)&&(e=r.BEFORE_ATTR),t++);break;case r.SELF_CLOSE:s===">"?(f=!0,t++,e=r.DONE):t++;break;default:t++}}const i=u+l.length,g=e!==r.DONE;return!f&&h.has(l.toLowerCase())&&(f=!0),{tagName:l,isClosing:o,isSelfClosing:f,start:T,end:t,tagNameStart:u,tagNameEnd:i,isIncomplete:g}}function b(n,a,e){let l=e,o=0;for(;l<n.length;){const f=n[l];if(f==="-")o++;else{if(f===">"&&o>=2)return{tagName:"",isClosing:!1,isSelfClosing:!0,start:a,end:l+1,tagNameStart:-1,tagNameEnd:-1,isIncomplete:!1,isComment:!0};o=0}l++}return null}function w(n,a){let e=a;for(;e<n.length;){if(n[e]==="]"&&n.substr(e,3)==="]]>")return{skipped:!0,end:e+3};e++}return null}function I(n,a,e){let l=e;for(;l<n.length;){if(n[l]===">")return{tagName:"",isClosing:!1,isSelfClosing:!0,start:a,end:l+1,tagNameStart:-1,tagNameEnd:-1,isIncomplete:!1,isSkipped:!0};l++}return null}function k(n,a,e){e===void 0&&(e=!1);let l=-1,o=a;const f=Math.max(0,a-200);for(e&&o>0&&(o=a-1);o>=f;){if(n[o]===">")return null;if(n[o]==="<"){l=o;break}o--}if(l===-1)return null;const T=S(n,l);return!T||T.isComment||T.isSkipped||T.tagNameStart===-1||!(a>=T.tagNameStart&&a<=T.tagNameEnd+1)?null:T}function L(n,a){let e=a;const l=Math.max(0,a-1e4);for(;e>=l;)if(n[e]==="<"){const o=S(n,e);if(o&&!o.isClosing&&!o.isSelfClosing){const f=o.tagName.toLowerCase();if(O.has(f)){const T=new RegExp("</"+f+"[^>]*>","gi"),u=n.substring(o.end,a);if(!T.test(u))return!0}}o?e=o.start-1:e--}else e--;return!1}function D(n,a){let e=0,l=a-1;for(;l>=0;){const o=n[l];if(o==="}")e++;else if(o==="{"){if(e--,e<0)return!0}else{if(o===">"&&e===0)break;if(o==="<"&&e===0)break}l--}return!1}const C={BACKWARD_LIMIT:5e3,FORWARD_LIMIT:1e4};function M(n,a,e,l){l===void 0&&(l=C.FORWARD_LIMIT);const o=e.toLowerCase();if(h.has(o))return null;let f=1,T=a;const u=Math.min(n.length,a+l);for(;T<u;){const t=n.indexOf("<",T);if(t===-1||t>=u)break;if(L(n,t)){const g=n.indexOf(">",t);if(g===-1)break;T=g+1;continue}const i=S(n,t);if(!i){T=t+1;continue}if(i.isComment||i.isSkipped){T=i.end;continue}if(i.tagName.toLowerCase()===o)if(i.isClosing){if(f--,f===0)return{start:t,end:i.end,tagName:i.tagName,tagNameStart:i.tagNameStart,tagNameEnd:i.tagNameEnd}}else!i.isSelfClosing&&!h.has(i.tagName.toLowerCase())&&f++;T=i.end}return null}function x(n,a,e,l){l===void 0&&(l=C.BACKWARD_LIMIT);const o=e.toLowerCase();if(h.has(o))return null;const f=[];let u=Math.max(0,a-l);for(;u<a;){const i=n.indexOf("<",u);if(i===-1||i>=a)break;if(L(n,i)){const s=n.indexOf(">",i);if(s===-1)break;u=s+1;continue}const g=S(n,i);g&&!g.isComment&&!g.isSkipped&&g.tagName.toLowerCase()===o&&f.push(g),g?u=g.end:u=i+1}let t=1;for(let i=f.length-1;i>=0;i--){const g=f[i];if(!(g.isSelfClosing||h.has(g.tagName.toLowerCase()))){if(g.isClosing)t++;else if(t--,t===0)return{start:g.start,end:g.end,tagName:g.tagName,tagNameStart:g.tagNameStart,tagNameEnd:g.tagNameEnd}}}return null}function V(n,a,e){return!(L(n,a)||(e==="jsx"||e==="tsx")&&D(n,a))}class G{constructor(){this._appliedVersionIds=new Set,this._maxVersionIds=50,this._ownEditDepth=0,this._editingSessions=new Map}shouldProcessChange(a){if(this._ownEditDepth>0)return!1;const e=a.getAlternativeVersionId();return this._appliedVersionIds.has(e)?(this._appliedVersionIds.delete(e),!1):!0}applyEdit(a,e){this._ownEditDepth++;try{a.pushEditOperations([],[e],function(){return null})}finally{this._ownEditDepth--}const l=a.getAlternativeVersionId();this._appliedVersionIds.add(l),this._appliedVersionIds.size>this._maxVersionIds&&Array.from(this._appliedVersionIds).slice(0,20).forEach((function(f){this._appliedVersionIds.delete(f)}).bind(this))}getOriginalTagName(a,e,l,o){const f=a.uri?a.uri.toString():"default",T=e.isClosing,u=e.tagName,t=l.text||"",i=l.rangeLength||0,g=i===0&&t.length>0,s=t===""&&i>0;let c=this._editingSessions.get(f);const d=c&&c.isClosing===T;if(g){if(d){const N=c.lastTagName;return c.lastTagName=u,N}const m=o-e.tagNameStart;if(m>=0&&m<=u.length){const N=u.substring(0,m),E=u.substring(m+t.length),_=N+E;if(_.length>0)return c={originalTagName:_,isClosing:T,lastTagName:u},this._editingSessions.set(f,c),_}}if(s){if(d){const m=c.lastTagName;return c.lastTagName=u,m}return u}if(d){const m=c.lastTagName;return c.lastTagName=u,m}return c={originalTagName:u,isClosing:T,lastTagName:u},this._editingSessions.set(f,c),u}clearEditingTag(a){const e=a.uri?a.uri.toString():"default";this._editingSessions.delete(e)}dispose(){this._appliedVersionIds.clear(),this._editingSessions.clear(),this._ownEditDepth=0}}const P=["html","htm","vue","jsx","tsx"];let A=null;const B=`# Auto Rename Tag 插件

## 简介

在编辑 HTML/Vue 模板时，自动同步重命名匹配的开始标签和结束标签。修改开始标签名时，对应的结束标签会自动更新；反之亦然。

## 功能特性

- **自动同步**：修改开始标签时自动更新结束标签，修改结束标签时自动更新开始标签
- **多语言支持**：支持 HTML、Vue 模板中的标签
- **实时响应**：在输入过程中实时同步，无需额外操作
- **注册命令**：提供 \`autoRenameTag.rename\` 命令，可通过命令面板手动触发

## 注册命令

| 命令 ID | 说明 |
|---------|------|
| \`autoRenameTag.rename\` | 手动触发标签重命名 |

## 技术实现

- 纯前端插件，无 Java 后端代码
- 监听 Monaco Editor 的文档内容变更事件
- 通过正则匹配检测标签修改，定位对应的开始/结束标签
- 使用 Monaco Editor 的编辑操作 API 执行同步替换

## 项目结构

\`\`\`
auto-rename-tag/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：标签监听 + 同步逻辑
    ├── manifest.json
    ├── package.json
    └── vite.config.js
\`\`\`

## 构建

\`\`\`bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
\`\`\`

构建产物：\`target/auto-rename-tag-plugin-1.0.0.jar\``;function U(n,a){console.log("Auto Rename Tag plugin activated (v2.0)"),A=new G;const e=a._eventBus;function l(t){const{document:i,editor:g,model:s,changes:c}=t;if(!i||!g||!s||!c)return;const d=i.language||u(i.path);if(P.includes(d)&&A.shouldProcessChange(s))for(const m of c)o(s,m,d)}function o(t,i,g){const s=t.getValue(),c=t.getOffsetAt({lineNumber:i.range.startLineNumber,column:i.range.startColumn}),d=(i.text===""||i.text.length===0)&&i.rangeLength>0;if(!V(s,c,g))return;const m=k(s,c,d);if(!m){d||A.clearEditingTag(t);return}const N=m.tagName;if(!N)return;const E=f(i,m,s,c,t);if(E!==N&&!(!E||E.length===0)&&!h.has(N.toLowerCase()))if(m.isClosing){const _=x(s,m.start,E,C.BACKWARD_LIMIT);_&&T(t,_.tagNameStart,_.tagNameEnd,N)}else{const _=M(s,m.end,E,C.FORWARD_LIMIT);_&&T(t,_.tagNameStart,_.tagNameEnd,N)}}function f(t,i,g,s,c){return A.getOriginalTagName(c,i,t,s)}function T(t,i,g,s){const c=t.getPositionAt(i),d=t.getPositionAt(g);A.applyEdit(t,{range:{startLineNumber:c.lineNumber,startColumn:c.column,endLineNumber:d.lineNumber,endColumn:d.column},text:s})}function u(t){if(!t)return"";const i=t.split(".").pop().toLowerCase();return{html:"html",htm:"html",vue:"vue",jsx:"jsx",tsx:"tsx"}[i]||i}e&&e.$on("document-change",l),n.subscriptions.add({dispose(){e&&e.$off("document-change",l),A&&(A.dispose(),A=null)}})}function F(){console.log("Auto Rename Tag plugin deactivated")}window.__pluginExports={activate:U,deactivate:F,readme:B,contributes:{commands:[{id:"autoRenameTag.rename",title:"Rename Tag",category:"Auto Rename Tag"}]}}})();
