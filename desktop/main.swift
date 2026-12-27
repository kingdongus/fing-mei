import Cocoa
import WebKit

final class PetWindow: NSPanel, WKScriptMessageHandler, WKNavigationDelegate {
    private let web = WKWebView(frame: .zero)
    private let status = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    private var state = UserDefaults.standard.dictionary(forKey: "pet") ?? [:]
    private var anchor: NSPoint?
    private var ringOpen = false
    private var hoverTimer: Timer?
    private var lastPointer: NSPoint?
    private var outsideMonitor: Any?
    private var ignoreControlRelease = false
    private var dragged = false

    init(size: NSSize) {
        super.init(contentRect: NSRect(origin: .zero, size: size),
                   styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        backgroundColor = .clear
        isOpaque = false
        hasShadow = false
        acceptsMouseMovedEvents = true
        hidesOnDeactivate = false
        level = .floating
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        web.setValue(false, forKey: "drawsBackground")
        web.navigationDelegate = self
        web.configuration.userContentController.add(self, name: "pet")
        web.frame = NSRect(origin: .zero, size: size)
        contentView = web
        status.button?.title = "🐉"
        status.button?.target = self
        status.button?.action = #selector(showMenu)
        home()
        let url = Bundle.main.url(forResource: "pet", withExtension: "html")!
        web.loadFileURL(url, allowingReadAccessTo: url)
    }

    private func home() {
        guard let area = NSScreen.main?.visibleFrame else { return }
        setFrameOrigin(NSPoint(x: area.maxX - frame.width - 25, y: area.minY))
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let data = try! JSONSerialization.data(withJSONObject: state)
        let saved = state.isEmpty ? "null" : String(decoding: data, as: UTF8.self)
        web.evaluateJavaScript("startPet(\(saved))", completionHandler: nil)
        updateHover()
        orderFrontRegardless()
        // Track the tail and menu even while another app has focus.
        hoverTimer?.invalidate()
        hoverTimer = Timer.scheduledTimer(timeInterval: 1.0 / 30, target: self,
            selector: #selector(updateHover), userInfo: nil, repeats: true)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        if body["closeRing"] as? Bool == true {
            closeRing()
        } else if let dx = body["dx"] as? Double {
            guard !ringOpen, anchor == nil, let area = screen?.visibleFrame else { return }
            let x = frame.minX + CGFloat(dx)
            let bounded = max(area.minX, min(x, area.maxX - frame.width))
            if bounded != x {
                web.evaluateJavaScript("turn(\(dx > 0))", completionHandler: nil)
            }
            setFrameOrigin(NSPoint(x: bounded, y: frame.minY))
        } else if body["stats"] != nil {
            state = body
            UserDefaults.standard.set(body, forKey: "pet")
        }
    }

    private func toggleRing() {
        if ringOpen { closeRing(); return }
        anchor = nil
        ringOpen = true
        web.evaluateJavaScript("showRing(true)", completionHandler: nil)
        lastPointer = nil
        outsideMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) {
            [weak self] _ in self?.closeRing()
        }
    }

    @objc private func updateHover() {
        let mouse = mouseLocationOutsideOfEventStream
        // Match the centered canvas in ring.css, even when the pointer hasn't moved.
        let canvas = NSRect(x: web.bounds.midX - 127.5, y: web.bounds.midY - 108,
                            width: 255, height: 216)
        let passThrough = !ringOpen && anchor == nil && !canvas.contains(mouse)
        if ignoresMouseEvents != passThrough { ignoresMouseEvents = passThrough }
        let point = anchor == nil && web.bounds.contains(mouse) ? mouse : NSPoint(x: -1, y: -1)
        guard point != lastPointer else { return }
        lastPointer = point
        web.evaluateJavaScript("petHover(\(point.x),\(frame.height - point.y))", completionHandler: nil)
    }

    private func closeRing() {
        guard ringOpen else { return }
        if let monitor = outsideMonitor { NSEvent.removeMonitor(monitor) }
        lastPointer = nil
        outsideMonitor = nil
        ringOpen = false
        updateHover()
        web.evaluateJavaScript("showRing(false)", completionHandler: nil)
    }

    override func sendEvent(_ event: NSEvent) {
        if event.type == .leftMouseUp && ignoreControlRelease {
            ignoreControlRelease = false
            return
        }
        if event.type == .leftMouseDown {
            ignoreControlRelease = event.modifierFlags.contains(.control)
        }
        if event.type == .rightMouseDown ||
            (event.type == .leftMouseDown && ignoreControlRelease) {
            toggleRing()
            return
        }
        if event.type == .rightMouseUp || event.type == .rightMouseDragged { return }
        if ringOpen {
            switch event.type {
            case .leftMouseDown, .leftMouseUp:
                let point = event.locationInWindow
                let y = frame.height - point.y
                let down = event.type == .leftMouseDown
                web.evaluateJavaScript("ringPointer(\(point.x),\(y),\(down))", completionHandler: nil)
                return
            case .leftMouseDragged: return
            default: break
            }
        }
        switch event.type {
        case .leftMouseDown:
            anchor = event.locationInWindow
            dragged = false
        case .leftMouseDragged:
            guard let point = anchor else { return }
            dragged = true
            let mouse = NSEvent.mouseLocation
            guard let area = NSScreen.screens.first(where: { $0.frame.contains(mouse) })?.visibleFrame else { return }
            let x = max(area.minX, min(mouse.x - point.x, area.maxX - frame.width))
            let y = max(area.minY, min(mouse.y - point.y, area.maxY - frame.height))
            setFrameOrigin(NSPoint(x: x, y: y))
        case .leftMouseUp:
            if anchor != nil && !dragged { act("pet") }
            anchor = nil
            updateHover()
        default: super.sendEvent(event)
        }
    }

    private func act(_ name: String) {
        web.evaluateJavaScript("choose('\(name)')", completionHandler: nil)
    }

    @objc private func showMenu() {
        closeRing()
        let menu = NSMenu()
        menu.autoenablesItems = false
        func add(_ title: String, _ key: String = "", enabled: Bool = true) {
            let item = menu.addItem(withTitle: title, action: #selector(selected(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = key
            item.isEnabled = enabled && !key.isEmpty
        }
        let sleeping = (state["nap"] as? Double ?? 0) > Date().timeIntervalSince1970
        add("Fing Mei")
        if let values = state["stats"] as? [Double] {
            for (name, value) in zip(["Food", "Joy", "Hygiene", "Energy"], values) {
                add("\(name)   \(Int(value.rounded()))%")
            }
        }
        menu.addItem(.separator())
        add("Feed Dumplings", "feed", enabled: !sleeping)
        add("Play Ball", "play", enabled: !sleeping)
        add("Clean", "clean", enabled: !sleeping)
        add(sleeping ? "Wake Up" : "Nap for 30 Minutes", "nap")
        add("Run", "run", enabled: !sleeping)
        menu.addItem(.separator())
        add((state["roam"] as? Bool ?? true) ? "Stay Here" : "Roam Freely", "roam")
        add("Bring Home", "home")
        add("Quit Fing Mei", "quit")
        menu.popUp(positioning: nil, at: NSEvent.mouseLocation, in: nil)
    }

    @objc private func selected(_ item: NSMenuItem) {
        guard let name = item.representedObject as? String else { return }
        switch name {
        case "quit": NSApp.terminate(nil)
        case "home": home()
        default: act(name)
        }
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
// Keep WebKit's viewport stable. The pet stays 255 × 216 inside the transparent ring.
let pet = PetWindow(size: NSSize(width: 416, height: 416))
app.run()
