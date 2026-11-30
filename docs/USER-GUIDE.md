# Using SiteWalk

Open https://cas-tx.com/Sitewalk/ on a desktop, phone or tablet. This is a release candidate: use sample information until the physical-device acceptance checklist is complete. The Riverside project and drawing are demonstration content, not construction documents.

## Projects and site walks

The app opens on Projects. Use New project to enter the job name and site location. Creating a project does not create a walk: open the project, then choose Start site walk when you are ready to document a visit. The walk dialog shows which project will receive the new record. For a return visit, Drawings for this visit can reuse drawing originals from an earlier walk in the same project. Each reused drawing starts with clean markup; the earlier visit’s annotations, notes and media stay separate. X, Cancel or Escape dismisses a dialog without creating anything.

Search projects by name or location, sort by latest walk or project name, and open a project to see its visits. Inside a project, search walk titles, filter All walks, In progress, Completed or Archived, and sort by newest visit, oldest visit or walk name. Open walk takes you to that visit's drawings, notebook, media, findings, checklists and report. Use Continue walk on Projects to resume an unfinished visit; project cards also offer Resume walk. Archived projects and walks never appear in those shortcuts. Use the Projects or project-name breadcrumb to move back up a level. Clear search removes only the search text and keeps your status filter. Show all walks resets the walk filter; Show active projects returns from an empty archive. Clear controls remain available beside the search field when results are present. Large workspaces show 24 projects or 20 visits per page; Previous/Next moves between pages. Search and status filters always cover all records, including those on other pages.

Inside a walk, Recent site walks keeps the current visit and up to five other recent visits within reach. All site walks opens the full searchable project list, clearing any earlier walk search/filter while retaining your sort choice. Archived visits stay out of the recent list.

Edit project changes the job name and location. Edit inside a walk changes only its title. Finish walk opens a review before marking a visit complete; Reopen walk allows follow-up work. Each walk keeps its own records. Stop an audio recording before switching walks or projects.

Archive project removes the job from the active list while preserving all its records and originals. Find it under Archived, open it and choose Restore project. Individual walks can also be archived and restored from their project's Archived filter. Archives remain in local and remote backups.

## Capture evidence

Photo opens a live camera or upload choice in the browser and the device camera in a native app. Video records in the browser; native apps use the device video picker/camera. Audio records a voice note, with pause/resume and Stop recording controls. Keep the app in the foreground. Backgrounding stops the recording and attempts to save captured content; this is not a background recorder.

In Media, review playback, add captions and download/share originals. A caption can hold room, floor, equipment tag or other context. Files are retained separately from drawings and notes. Supported uploads are JPG/PNG/WebP photographs; MP4/MOV/WebM/Ogg video; M4A/MP3/WAV/Ogg/WebM audio. Drawing files are limited to 150 MB and individual media to 300 MB. Recordings stop at approximately 250 MB. Smaller clips are easier to review and back up.

After stopping audio, wait for Saving… to finish before switching projects or finishing the walk. The recording controls remain disabled while the original file is being stored. While microphone permission is pending, Cancel capture cancels the request. Closing a photo/video window also cancels pending capture; granting permission later will not start that cancelled session.

Once a photo is being saved, closing its camera window lets that save finish in the original walk. A confirmation appears without closing another dialog or moving you away from your current work.

## Drawings and handwritten notes

Upload a multi-page PDF, JPG, PNG or WebP under Drawings. Choose a sheet/page. Use the pen, highlight, rectangle, arrow or text tool; choose an ink color and use Undo to remove the last mark. Markup is kept separately from the original. Choose Scroll to move around the drawing, and Zoom for detail. Save image exports the currently marked-up sheet as PNG.

Use Pin observation to attach a finding to the point you select on a drawing. Record its title, priority, location, trade, due date and description. Update status under Findings. Attach existing media in the finding form when useful.

Add note creates a notebook page with typed text and a handwriting area. A mouse, finger or compatible stylus can draw. Notes and ink save after edits. The visible save indicator reports failures; keep the page open and export a backup if saving fails. Retry save writes the current notes again after storage is available. Unsaved notes remain available when moving between walk sections, and the app requests a browser leave-page warning while a save is pending or failed. Browser warnings are not a substitute for a verified backup.

On phones, the walk section buttons wrap so Notebook, Findings, Checklist and Report remain visible. Menu opens the project navigation; use Close menu, tap outside it or press Escape to return. Activity entries open the specific note, drawing or media record you selected.

## Checklists and reports

Choose a general, MEP or punch inspection checklist, or enter a custom one. Mark each entry pending, pass, fail or not applicable and add an explanation where needed.

Finish walk opens a review showing drawing/note/media counts, open findings, unchecked checklist items and failed checklist items. Review those sections or choose Keep walking. Complete walk saves the completed status and opens the report; it does not resolve findings or pass checklist items. Reopen walk lets you continue the visit. Completed visits also have a View report shortcut in the project list.

Report provides a printable summary and a downloadable PDF. The PDF includes notes, sketches, findings, checklists, marked-up drawing pages, supported photo previews and a media register. Audio/video originals remain playable in Media and are included in the complete backup. A PDF report is not a full data backup.

## Offline work and recovery

Open the web app online before going into the field. Its offline cache installs in the background. Install/Add to Home Screen provides a standalone window on supported browsers. Native apps bundle the interface. Device storage remains available without a remote account.

Export downloads a complete JSON backup containing every project and original file. Keep it in a separate location. Under Help & device storage, Restore backup adds copies without replacing existing work. Large backup files need substantial free memory; avoid accumulating huge media collections in a single workspace.

Archive hides an item while retaining it and its original. Help & device storage → Archived items restores it. Recover recordings lists interrupted sessions with saved chunks. Review any recovered clip before relying on it; its ending may be incomplete.

If another tab saves newer work, the older tab refuses to overwrite it. Export that tab if it contains unsaved edits, reload, and restore its backup as additional projects if needed.

## Updating without closing your other tabs

When an update is ready, choose **Update this tab**. Only that tab reloads; the other tabs keep their current app version and any unfinished work. The updated tab returns to the project, visit and section you were using. **Later** dismisses the notice. Under **Help & device storage**, choose **Check for updates** to check again.

Stop and save recordings, finish imports, and finish or cancel open forms before updating. A failed save blocks the update: use Retry save or download a backup before leaving the tab. Updating never clears your workspace or original files. Normal multi-tab save-conflict protection still applies; finish editing in one tab before continuing in another.

For an older cached version that has no update button, open [the update page](https://cas-tx.com/Sitewalk/update.html) in a separate tab, then choose **Load latest SiteWalk here**. Leave any unfinished work in its original tab until you save or export it. You do not need to close every tab or clear browser data.

Native iPhone/iPad and Android packages update through installation of a newer app package, not this web update control. Continue keeping independent workspace backups.

## Optional private remote backup

An installation-owner invitation is required to create a backup account. There is no shared demo login. Use a unique password of at least 12 characters. Remote backup → Back up now stores a private server copy; automatic backup can run after saves. This is backup and restore, not live multi-device collaboration.

On another device, sign in and choose Restore latest as copies. If another device has saved newer work, restore it before backing up again. A conflict never silently overwrites the newer server snapshot. The default account quota is 2 GiB.

Changing your password signs out older sessions. Deleting a remote account requires its password and typing DELETE; device-local work remains. Clearing browser data or uninstalling a native app removes local data, so verify an independent backup first. See the in-app Data & privacy page for storage and retention details.
