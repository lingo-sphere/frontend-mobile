const fs = require('fs');
const path = require('path');

// 1. Fix ws for @expo/ws-tunnel (adds WebSocket.WebSocket = WebSocket)
const wsIndexPath = path.resolve(__dirname, '../node_modules/ws/index.js');
if (fs.existsSync(wsIndexPath)) {
  const content = fs.readFileSync(wsIndexPath, 'utf8');
  if (!content.includes('WebSocket.WebSocket = WebSocket;')) {
    const updated = content.replace(
      'module.exports = WebSocket;',
      'WebSocket.WebSocket = WebSocket;\n\nmodule.exports = WebSocket;'
    );
    fs.writeFileSync(wsIndexPath, updated, 'utf8');
    console.log('[fix-ws] Successfully patched ws to support @expo/ws-tunnel');
  }
}

// 2. Fix react-native-css-interop stringify crash and UI freeze
const renderComponentPath = path.resolve(
  __dirname,
  '../node_modules/react-native-css-interop/dist/runtime/native/render-component.js'
);
if (fs.existsSync(renderComponentPath)) {
  const content = fs.readFileSync(renderComponentPath, 'utf8');
  const safeStringify = `function stringify(object) {
    try {
        const shallow = {};
        for (const key of Object.keys(object || {})) {
            if (key === 'children' || key.startsWith('_')) continue;
            const val = object[key];
            if (typeof val === 'function') shallow[key] = '[Function]';
            else if (typeof val === 'object' && val !== null) {
                shallow[key] = Array.isArray(val) ? '[Array]' : '[Object]';
            } else {
                shallow[key] = val;
            }
        }
        return JSON.stringify(shallow, null, 2);
    } catch {
        return '[Unserializable]';
    }
}`;

  // If the old stringify with seen = new WeakSet() exists, replace it
  const matchOld = content.match(/function stringify\(object\) \{[\s\S]*?return newValue;\s*\}, 2\);\s*\}/);
  if (matchOld) {
    fs.writeFileSync(renderComponentPath, content.replace(matchOld[0], safeStringify), 'utf8');
    console.log('[fix-ws] Successfully patched react-native-css-interop safe stringify');
  }
}
