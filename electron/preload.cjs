const { contextBridge, ipcRenderer } = require('electron');


contextBridge.exposeInMainWorld('api', {
  getUserDataPath: () => ipcRenderer.invoke('path.userData'),
  readFile: (p) => ipcRenderer.invoke('fs.readFile', p),
  writeFile: (p, data) => ipcRenderer.invoke('fs.writeFile', p, data)
});
