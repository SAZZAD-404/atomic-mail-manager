const { contextBridge, ipcRenderer } = require('electron');
const accounts = ipcRenderer.sendSync('accounts:get');
const skill = ipcRenderer.sendSync('skill:get');

contextBridge.exposeInMainWorld('atomicAccounts', accounts);
contextBridge.exposeInMainWorld('atomicSkill', skill);
contextBridge.exposeInMainWorld('atomicAPI', {
  saveCustomAccount: (account) => ipcRenderer.invoke('accounts:save-custom', account),
  deleteAccount: (email) => ipcRenderer.invoke('accounts:delete', email),
  updateAccount: (patch) => ipcRenderer.invoke('accounts:update', patch),
  exportAccounts: (options) => ipcRenderer.invoke('accounts:export', options),
  setViewVisible: (webContentsId, visible) => ipcRenderer.send('view:visibility', webContentsId, !!visible),
  securityStatus: () => ipcRenderer.sendSync('security:status'),
  unlockApp: (password) => ipcRenderer.invoke('security:unlock', password),
  lockApp: () => ipcRenderer.invoke('security:lock'),
  setAppPassword: (payload) => ipcRenderer.invoke('security:set-password', payload),
  removeAppPassword: (password) => ipcRenderer.invoke('security:remove-password', password),
  setAutoLock: (minutes) => ipcRenderer.invoke('security:set-autolock', minutes),
  setWindowTitle: (title) => ipcRenderer.send('window:set-title', title),
  copyText: (text) => ipcRenderer.invoke('clipboard:write-text', text),
  downloadSkill: () => ipcRenderer.invoke('skill:download'),
  isFullscreen: () => ipcRenderer.sendSync('window:is-fullscreen'),
  onFullscreenChange: (callback) => {
    const listener = (_event, isFullscreen) => callback(!!isFullscreen);
    ipcRenderer.on('window:fullscreen', listener);
    return () => ipcRenderer.removeListener('window:fullscreen', listener);
  }
});
