// Print a client configuration for this checkout, without reading or changing the user's client settings.
import { fileURLToPath } from 'node:url';

const port=process.env.PORT||'18432';
if(!/^\d{1,5}$/.test(port)||+port<1||+port>65535)throw Error('Invalid local PORT');
const tryout={
  command:process.execPath,
  args:[fileURLToPath(new URL('../mcp.mjs',import.meta.url))],
  env:{PORT:port}
};
console.log(JSON.stringify({mcpServers:{tryout}},null,2));
