// Puts a small launcher in front of the program, because these switches must be there before Chromium starts.
const fs = require('node:fs'), path = require('node:path');
exports.default = async ({ appOutDir }) => {
  const exe = path.join(appOutDir, 'hyperline'); fs.renameSync(exe, `${exe}.bin`);
  fs.writeFileSync(exe, `#!/bin/bash
here="$(dirname "$(readlink -f "$0")")"
# X11 is what Steam's Game Mode expects. Chromium's sandbox can hang when Steam starts the program,
# and the window only ever shows the files inside this package, so it is off.
exec "$here/hyperline.bin" --ozone-platform=x11 --ignore-gpu-blocklist --no-sandbox "$@"
`, { mode: 0o755 });
};
