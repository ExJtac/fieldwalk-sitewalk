import UIKit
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
        guard attempt < 100 else { return }
        webView?.evaluateJavaScript("!!document.querySelector('.page-heading')") { [weak self] result, _ in
            guard let self = self else { return }
            if (result as? Bool) != true {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.runAcceptanceWhenReady(attempt: attempt + 1) }
                return
            }
            let script = #"""
            (async () => {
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
                const recovery = await native.nativeReadState();
                if (!recovery.projects.some(p => p.walks.some(w => w.notes.some(n => n.text === note.value)))) throw Error('Native recovery copy not found');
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
                result.passed = true;
              } catch (e) { result.error = e.message; }
              await native.nativeWriteBlob('acceptance-result', new Blob([JSON.stringify(result)], { type: 'application/json' }));
            })();
            """#
            self.webView?.evaluateJavaScript(script)
        }
    }
    #endif
}
