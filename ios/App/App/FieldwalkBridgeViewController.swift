import UIKit
import WebKit
import Capacitor

class FieldwalkBridgeViewController: CAPBridgeViewController {
    private var acceptanceStarted = false
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        #if DEBUG
        guard ProcessInfo.processInfo.arguments.contains("--fieldwalk-acceptance"), !acceptanceStarted else { return }
        acceptanceStarted = true
        runAcceptanceWhenReady(attempt: 0)
        #endif
    }
    #if DEBUG
    private func runAcceptanceWhenReady(attempt: Int) {
        guard attempt < 200 else {
            writeAcceptanceResult(["passed": false, "error": "Application did not reach ready state in 50 seconds"])
            return
        }
        webView?.evaluateJavaScript("!!document.querySelector('.page-heading')") { [weak self] result, _ in
            guard let self = self else { return }
            if (result as? Bool) != true {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { self.runAcceptanceWhenReady(attempt: attempt + 1) }
                return
            }
            let script = #"""
              const native = await import(new URL('native.js', document.baseURI).href);
              const app = await import(new URL('app.js', document.baseURI).href);
              const result = { platform: 'ios-simulator', passed: false, checks: [] };
              try {
                if (!native.isNative()) throw Error('Native bridge not detected');
                result.checks.push('native bridge');
                await app.action('new-note');
                const title = document.querySelector('#note-title');
                title.value = 'iOS simulator acceptance';
                title.dispatchEvent(new Event('input', { bubbles: true }));
                const note = document.querySelector('#note-text');
                note.value = 'Native iOS filesystem and notebook verification';
                note.dispatchEvent(new Event('input', { bubbles: true }));
                await new Promise(r => setTimeout(r, 1000));
                let recovery;
                for (let attempt = 0; attempt < 100; attempt++) {
                  recovery = await native.nativeReadState();
                  if (recovery?.projects.some(p => p.walks.some(w => w.notes.some(n => n.text === note.value)))) break;
                  await new Promise(r => setTimeout(r, 100));
                }
                if (!recovery?.projects.some(p => p.walks.some(w => w.notes.some(n => n.text === note.value)))) throw Error('Native recovery copy not found');
                result.checks.push('notebook saved to native filesystem');
                await native.nativeWriteBlob('ios-original-fixture', new Blob(['ios fixture'], { type: 'text/plain' }));
                if (await (await native.nativeReadBlob('ios-original-fixture')).text() !== 'ios fixture') throw Error('Original file did not round trip');
                result.checks.push('native original-file persistence');
                await app.navigate('drawings');
                if (!document.querySelector('#base-canvas')?.width) throw Error('Drawing canvas did not render');
                result.checks.push('drawing canvas');
                await app.navigate('report');
                const { get } = await import(new URL('storage.js', document.baseURI).href);
                const state = await get('data', 'state'), project = state.projects.find(p => p.id === state.selected), walk = project.walks.find(w => w.id === project.selectedWalk);
                const { createReport } = await import(new URL('report.js', document.baseURI).href);
                const pdf = await createReport(project, walk);
                if (pdf.size < 1000) throw Error('PDF report is empty');
                await native.nativeWriteBlob('ios-report-fixture', pdf);
                result.checks.push('native PDF generation');
                if (cloudInvite) {
                  const cloud = await import(new URL('cloud.js', document.baseURI).href);
                  const storage = await import(new URL('storage.js', document.baseURI).href);
                  const password = crypto.randomUUID() + '-acceptance', email = `ios-${crypto.randomUUID()}@example.invalid`;
                  let created = false;
                  try {
                    await cloud.signUp('iOS acceptance', email, password, cloudInvite); created = true;
                    const c = document.createElement('canvas'); c.width = 80; c.height = 80; c.getContext('2d').fillRect(0, 0, 80, 80);
                    const blob = await new Promise(r => c.toBlob(r, 'image/png')), fileId = storage.id();
                    await storage.put('files', fileId, blob);
                    walk.media.push({id: storage.id(), fileId, name:'ios-qa.png', type:'photo', date:new Date().toISOString(), caption:'Synthetic acceptance image'});
                    await cloud.backupNow(state); await cloud.signOut(); await cloud.signIn(email, password);
                    await cloud.restoreCloud(app.restoreBackup);
                    result.checks.push('native HTTPS account, session, original upload, backup and restore');
                  } finally { if(created) await cloud.deleteAccount(password); }
                }
                const waitFor = async (check, message) => { for(let i=0;i<100;i++){if(await check())return;await new Promise(r=>setTimeout(r,100));}throw Error(message);};
                const projectApp = await import(new URL('app.js',document.baseURI).href);
                const projectStore = await import(new URL('storage.js',document.baseURI).href);
                const selected = async()=>{const s=await projectStore.get('data','state');return s.projects.find(p=>p.id===s.selected);};
                await projectApp.action('new-project');
                document.querySelector('#modal [name=name]').value='Native workflow '+crypto.randomUUID().slice(0,8);
                document.querySelector('#modal form').requestSubmit();
                await waitFor(()=>!document.querySelector('#modal').open,'Project did not save');
                if((await selected()).walks.length!==0)throw Error('Project created a phantom walk');
                await projectApp.action('new-walk');document.querySelector('#modal [data-close-dialog]').click();
                if(document.querySelector('#modal').open||(await selected()).walks.length)throw Error('Cancel created a walk');
                await projectApp.action('new-walk');document.querySelector('#modal [name=name]').value='Native visit';document.querySelector('#modal form').requestSubmit();
                await waitFor(()=>!document.querySelector('#modal').open,'Walk did not save');
                await projectApp.navigate('projects');document.querySelector('[data-action^="resume-walk:"]').click();
                await waitFor(()=>document.querySelector('h1')?.textContent==='Native visit','Resume opened the wrong visit');
                await projectApp.action('finish');document.querySelector('#modal [data-cancel-dialog]').click();
                if((await selected()).walks[0].status!=='active')throw Error('Cancel completed the walk');
                await projectApp.action('finish');document.querySelector('#modal form').requestSubmit();
                await waitFor(()=>!document.querySelector('#modal').open&&!!document.querySelector('.report-sheet'),'Completion report missing');
                if((await selected()).walks[0].status!=='complete')throw Error('Completed status not persisted');
                await projectApp.action('finish');
                if((await selected()).walks[0].status!=='active')throw Error('Reopen failed');
                result.checks.push('project creation, cancel, resume, finish review and reopen');
                result.passed = true;
              } catch (e) { result.error = e.message; }
              return result;
            """#
            let args = ProcessInfo.processInfo.arguments
            let inviteIndex = args.firstIndex(of: "--fieldwalk-cloud-invite")
            let invite = inviteIndex.flatMap { $0 + 1 < args.count ? args[$0 + 1] : nil } ?? ""
            self.webView?.callAsyncJavaScript(script, arguments: ["cloudInvite": invite], in: nil, in: .page) { [weak self] response in
                switch response {
                case .success(let value): self?.writeAcceptanceResult(value as? [String: Any] ?? ["passed": false, "error": "No result returned"])
                case .failure(let error): self?.writeAcceptanceResult(["passed": false, "error": error.localizedDescription])
                }
            }
        }
    }
    private func writeAcceptanceResult(_ result: [String: Any]) {
        do {
            let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            let url = directory.appendingPathComponent("acceptance-result.json")
            try JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys]).write(to: url, options: .atomic)
        } catch { NSLog("Fieldwalk acceptance could not write result: %@", error.localizedDescription) }
    }
    #endif
}
