// Vá lỗi tương thích ws-tunnel và các cảnh báo runtime của react-native-css-interop sau khi cài đặt gói
const fs = require('fs');
const path = require('path');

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

const renderComponentPath = path.resolve(
  __dirname,
  '../node_modules/react-native-css-interop/dist/runtime/native/render-component.js'
);
if (fs.existsSync(renderComponentPath)) {
  let content = fs.readFileSync(renderComponentPath, 'utf8');
  let changed = false;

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

  const matchOld = content.match(/function stringify\(object\) \{[\s\S]*?return newValue;\s*\}, 2\);\s*\}/);
  if (matchOld) {
    content = content.replace(matchOld[0], safeStringify);
    changed = true;
    console.log('[fix-ws] Successfully patched react-native-css-interop safe stringify');
  }

  const reanimatedDepsPattern = 'return flattenAnimatedProps(style) || {};\n    }, [style]);';
  const reanimatedDepsReplacement = 'return flattenAnimatedProps(style) || {};\n    });';
  if (content.includes(reanimatedDepsPattern)) {
    content = content.replace(reanimatedDepsPattern, reanimatedDepsReplacement);
    changed = true;
    console.log('[fix-ws] Successfully patched react-native-css-interop Reanimated native deps warning');
  } else {
    const crlfPattern = 'return flattenAnimatedProps(style) || {};\r\n    }, [style]);';
    const crlfReplacement = 'return flattenAnimatedProps(style) || {};\r\n    });';
    if (content.includes(crlfPattern)) {
      content = content.replace(crlfPattern, crlfReplacement);
      changed = true;
      console.log('[fix-ws] Successfully patched react-native-css-interop Reanimated native deps warning');
    }
  }

  if (changed) {
    fs.writeFileSync(renderComponentPath, content, 'utf8');
  }
}

const cssInteropComponentsPath = path.resolve(
  __dirname,
  '../node_modules/react-native-css-interop/dist/runtime/components.js'
);
if (fs.existsSync(cssInteropComponentsPath)) {
  const content = fs.readFileSync(cssInteropComponentsPath, 'utf8');
  const imageBackgroundBlock = /\(0, api_1\.remapProps\)\(react_native_1\.ImageBackground,\s*\{\s*className:\s*"style",\s*imageClassName:\s*"imageStyle",\s*\}\);\r?\n?/;
  if (imageBackgroundBlock.test(content)) {
    const updated = content.replace(imageBackgroundBlock, '');
    fs.writeFileSync(cssInteropComponentsPath, updated, 'utf8');
    console.log('[fix-ws] Successfully patched react-native-css-interop ImageBackground deprecation warning');
  }
}
