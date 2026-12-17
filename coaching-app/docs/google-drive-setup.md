# Google Drive: client folders and signed agreements

The coach portal makes a folder for each new client inside your Google Drive "Clients" folder and saves their
signed agreement PDF there. It does this through a small script that runs under your own Google account, the same
kind you use for the calculator's Google Sheet. The script can only do three things: make a folder inside "Clients",
save a PDF into one of those folders, and list the files in one (so the portal can show a client's documents).

## The script

Paste this at script.google.com (replace everything in the editor):

```javascript
// Vital Fusion coach portal → Google Drive.
// Set two Script Properties (Project Settings → Script Properties):
//   SECRET     a long password you make up (the same one goes in Vercel as DRIVE_WEBHOOK_SECRET)
//   FOLDER_ID  the ID of your "Clients" folder (the part of its link after /folders/)
function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var body = JSON.parse(e.postData.contents);
    if (!props.getProperty('SECRET') || body.secret !== props.getProperty('SECRET')) return out({ ok: false, error: 'Wrong secret' });
    var clients = DriveApp.getFolderById(props.getProperty('FOLDER_ID'));

    if (body.action === 'folder') {
      var name = String(body.name || '').slice(0, 120);
      if (!name) return out({ ok: false, error: 'No name' });
      var existing = clients.getFoldersByName(name);
      var folder = existing.hasNext() ? existing.next() : clients.createFolder(name);
      return out({ ok: true, id: folder.getId(), url: folder.getUrl() });
    }

    if (body.action === 'pdf') {
      var target = DriveApp.getFolderById(String(body.folderId));
      // Only folders directly inside "Clients" are allowed.
      var parents = target.getParents();
      var inside = false;
      while (parents.hasNext()) if (parents.next().getId() === clients.getId()) inside = true;
      if (!inside) return out({ ok: false, error: 'That folder is not inside Clients' });
      var blob = Utilities.newBlob(Utilities.base64Decode(body.base64), 'application/pdf', String(body.filename || 'Agreement.pdf'));
      var file = target.createFile(blob);
      return out({ ok: true, id: file.getId(), url: file.getUrl() });
    }
    if (body.action === 'ping') return out({ ok: true });

    if (body.action === 'list') {
      var dir = DriveApp.getFolderById(String(body.folderId));
      var up = dir.getParents();
      var ours = false;
      while (up.hasNext()) if (up.next().getId() === clients.getId()) ours = true;
      if (!ours) return out({ ok: false, error: 'That folder is not inside Clients' });
      var files = [];
      var it = dir.getFiles();
      while (it.hasNext() && files.length < 50) {
        var f = it.next();
        files.push({ name: f.getName(), url: f.getUrl(), type: f.getMimeType(), updated: f.getLastUpdated().toISOString() });
      }
      files.sort(function (a, b) { return a.updated < b.updated ? 1 : -1; });
      return out({ ok: true, files: files });
    }
    return out({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
```

## Vercel

Project `vitalfusion-app` → Settings → Environment Variables (Production):

- `DRIVE_WEBHOOK_URL`: the script's Web app URL (ends in `/exec`)
- `DRIVE_WEBHOOK_SECRET`: the same password as the script's `SECRET`

Then redeploy. Code: `lib/drive.ts`.

## Updating the script later

Paste the new version over the old one, save, then Deploy → Manage deployments → pencil icon → Version: New version →
Deploy. The Web app URL stays the same, so nothing changes in Vercel.
