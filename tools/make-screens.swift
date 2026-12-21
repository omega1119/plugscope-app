// Renders the PlugScope desktop scene used inside the laptop bezel on the website.
//
//   swift tools/make-screens.swift <jobs.json>
//
// Run it through tools/make-screens.py, which builds the jobs file, converts the
// PNGs this writes to WebP and documents the inputs. Each job names one raw app
// capture (the window PNG from the app's self-capture mode) and one output PNG.
//
// The picture is exactly the laptop display, edge to edge, with no device frame,
// because the page supplies the bezel:
//   - 2560 x 1664 px, the screen cut-out of the bezel image in assets/images/Bezels.
//   - A themed wallpaper, a translucent menu bar with the Apple logo, the PlugScope
//     status item (highlighted) and the system status items, and the app popover
//     hanging from that status item.
//   - In the empty area beside the popover, the marketing copy of the matching App
//     Store panel: the app icon, a headline and a sub-headline, vertically centred on
//     the popover. The copy is the locale's own (see tools/make-screens.py).
//   - Nothing is drawn in the notch band (x 1124 to 1435 of the top 56 px): the bezel
//     image covers it. The status items sit well to either side.
//   - A right-to-left locale mirrors the desktop (macOS mirrors its menu bar): the
//     popover sits on the left and the copy on the right, right-aligned. The app
//     capture is not touched: the app draws its own mirrored interface.
//
// The menu bar, status items, popover framing, clock and the typesetting of the copy
// (Core Text lines, script fonts, wrap and shrink to fit, glyph and ink checks) follow
// scripts/composite_appstore_screenshots.py in the PlugScope app repo, so the website
// and the App Store panels read as the same Mac with the same words. The run stops,
// naming the locale and scene, if a caption does not fit, a glyph is missing, or the
// text would not contrast with the wallpaper behind it.

import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

struct Job: Decodable {
    let src: String
    let dst: String
    let style: String          // "light" or "dark"
    let label: String          // "<store locale>/<scene>", named in every error
    let rtl: Bool
    let appleLocale: String    // -AppleLocale of the store locale, for the clock format
    let menuIcon: String       // MenuIcon.pdf of the app
    let headline: String       // the App Store panel's headline for this scene and locale
    let subhead: String        // and its sub-headline
    let icon: String           // app icon PNG drawn above the headline
    let scriptFonts: [String]  // font families that carry the copy's script, tried first
}

// The laptop display in pixels, and the height of its menu bar (the notch depth).
let W = 2560
let H = 1664
let menuBarH: CGFloat = 56

let cs = CGColorSpaceCreateDeviceRGB()

func rgba(_ r: Double, _ g: Double, _ b: Double, _ a: Double) -> CGColor {
    CGColor(red: r, green: g, blue: b, alpha: a)
}

func roundedPath(_ r: CGRect, _ rad: CGFloat) -> CGPath {
    CGPath(roundedRect: r, cornerWidth: rad, cornerHeight: rad, transform: nil)
}

func fail(_ label: String, _ message: String) -> Never {
    fputs("\(label): \(message)\n", stderr)
    exit(1)
}

func loadImage(_ path: String) -> CGImage? {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(src, 0, nil)
}

// Tight bounding box (top-left origin) of the image's non-transparent pixels.
func opaqueBounds(_ img: CGImage, threshold: UInt8 = 8) -> CGRect {
    let w = img.width, h = img.height
    var buf = [UInt8](repeating: 0, count: w * h * 4)
    guard let c = CGContext(
        data: &buf, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return CGRect(x: 0, y: 0, width: w, height: h) }
    c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1)
    c.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
    var minX = w, minY = h, maxX = -1, maxY = -1
    for y in 0..<h {
        let row = y * w * 4
        for x in 0..<w where buf[row + x * 4 + 3] > threshold {
            if x < minX { minX = x }; if x > maxX { maxX = x }
            if y < minY { minY = y }; if y > maxY { maxY = y }
        }
    }
    if maxX < minX || maxY < minY { return CGRect(x: 0, y: 0, width: w, height: h) }
    return CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1)
}

// A black-on-clear PDF template glyph, recoloured to `tint`.
func tintedPDFGlyph(path: String, maxSize: CGSize, tint: CGColor) -> CGImage? {
    guard !path.isEmpty,
          let doc = CGPDFDocument(URL(fileURLWithPath: path) as CFURL),
          let page = doc.page(at: 1) else { return nil }
    let box = page.getBoxRect(.mediaBox)
    guard box.width > 0, box.height > 0 else { return nil }
    let s = min(maxSize.width / box.width, maxSize.height / box.height)
    let w = max(1, Int((box.width * s).rounded()))
    let h = max(1, Int((box.height * s).rounded()))
    guard let g = CGContext(
        data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }
    g.interpolationQuality = .high
    g.scaleBy(x: s, y: s)
    g.translateBy(x: -box.origin.x, y: -box.origin.y)
    g.drawPDFPage(page)
    g.setBlendMode(.sourceIn)
    g.setFillColor(tint)
    g.fill(box)
    return g.makeImage()
}

// Single-line system-font text, vertically centred on `midY`. It is set from `edgeX`
// as its left edge (`fromLeft`) or its right edge, and the far edge x is returned so
// the next item can be packed beside it. A character with no glyph stops the run.
@discardableResult
func drawText(_ ctx: CGContext, _ label: String, _ text: String, size: CGFloat, weight: Double,
              color col: CGColor, edgeX: CGFloat, midY: CGFloat, fromLeft: Bool) -> CGFloat {
    let base = CTFontCreateUIFontForLanguage(.system, size, nil) ?? CTFontCreateWithName("Helvetica" as CFString, size, nil)
    let desc = CTFontDescriptorCreateWithAttributes([kCTFontTraitsAttribute: [kCTFontWeightTrait: weight]] as CFDictionary)
    let font = CTFontCreateCopyWithAttributes(base, size, nil, desc)
    let attr = CFAttributedStringCreate(nil, text as CFString, [kCTFontAttributeName: font, kCTForegroundColorAttributeName: col] as CFDictionary)!
    let line = CTLineCreateWithAttributedString(attr)
    let units = Array(text.utf16)
    let lineStart = CTLineGetStringRange(line).location
    for run in CTLineGetGlyphRuns(line) as! [CTRun] {
        let runFont = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
        let runFontName = CTFontCopyPostScriptName(runFont) as String
        var glyphs = [CGGlyph](repeating: 0, count: CTRunGetGlyphCount(run))
        var indices = [CFIndex](repeating: 0, count: glyphs.count)
        CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &glyphs)
        CTRunGetStringIndices(run, CFRange(location: 0, length: 0), &indices)
        for (glyph, index) in zip(glyphs, indices) where glyph == 0 || runFontName.contains("LastResort") {
            fail(label, "the text \"\(text)\" has no glyph for U+\(String(units[index - lineStart], radix: 16, uppercase: true)) in \(runFontName)")
        }
    }
    ctx.textPosition = .zero
    let b = CTLineGetImageBounds(line, ctx)
    let x = fromLeft ? edgeX - b.origin.x : edgeX - b.width - b.origin.x
    let y = midY - b.height / 2 - b.origin.y
    ctx.textPosition = CGPoint(x: x, y: y)
    CTLineDraw(line, ctx)
    return fromLeft ? edgeX + b.width : x
}

// A soft radial pool of colour: opaque at the centre, clear at `radius`.
func blob(_ ctx: CGContext, x: CGFloat, y: CGFloat, radius: CGFloat, r: Double, g: Double, b: Double, a: Double) {
    let grad = CGGradient(
        colorsSpace: cs,
        colors: [rgba(r, g, b, a), rgba(r, g, b, a * 0.45), rgba(r, g, b, 0)] as CFArray,
        locations: [0.0, 0.45, 1.0]
    )!
    ctx.drawRadialGradient(grad, startCenter: CGPoint(x: x, y: y), startRadius: 0,
                           endCenter: CGPoint(x: x, y: y), endRadius: radius, options: [])
}

// An abstract wallpaper in the manner of the macOS ones: a smooth two-colour base with
// large soft pools of colour. It is drawn from numbers, so it is the same on every run.
func drawWallpaper(_ ctx: CGContext, dark: Bool) {
    let w = CGFloat(W), h = CGFloat(H)
    let base = CGGradient(
        colorsSpace: cs,
        colors: (dark ? [rgba(0.10, 0.07, 0.24, 1), rgba(0.03, 0.05, 0.15, 1)]
                      : [rgba(0.99, 0.93, 0.96, 1), rgba(0.90, 0.94, 1.00, 1)]) as CFArray,
        locations: [0.0, 1.0]
    )!
    ctx.drawLinearGradient(base, start: CGPoint(x: w, y: 0), end: CGPoint(x: 0, y: h), options: [])
    if dark {
        blob(ctx, x: w * 0.20, y: h * 0.70, radius: 1500, r: 0.14, g: 0.30, b: 1.00, a: 0.60)
        blob(ctx, x: w * 0.82, y: h * 0.28, radius: 1300, r: 0.55, g: 0.20, b: 0.95, a: 0.55)
        blob(ctx, x: w * 0.48, y: h * 0.02, radius: 1000, r: 0.90, g: 0.25, b: 0.55, a: 0.30)
        blob(ctx, x: w * 0.04, y: h * 0.06, radius: 800, r: 0.10, g: 0.60, b: 0.95, a: 0.25)
    } else {
        blob(ctx, x: w * 0.20, y: h * 0.70, radius: 1500, r: 0.45, g: 0.70, b: 1.00, a: 0.70)
        blob(ctx, x: w * 0.82, y: h * 0.28, radius: 1300, r: 0.74, g: 0.60, b: 1.00, a: 0.65)
        blob(ctx, x: w * 0.48, y: h * 0.02, radius: 1000, r: 1.00, g: 0.72, b: 0.58, a: 0.55)
        blob(ctx, x: w * 0.04, y: h * 0.06, radius: 800, r: 0.60, g: 0.90, b: 1.00, a: 0.45)
    }
}

func clockText(_ job: Job) -> String {
    let gregorian = Calendar(identifier: .gregorian)
    var parts = DateComponents(calendar: gregorian, timeZone: TimeZone(secondsFromGMT: 0))
    parts.year = 2025; parts.month = 3; parts.day = 14; parts.hour = 9; parts.minute = 41
    guard let time = gregorian.date(from: parts) else { fail(job.label, "cannot build the clock time") }
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: job.appleLocale)
    formatter.calendar = gregorian
    formatter.timeZone = TimeZone(secondsFromGMT: 0)
    formatter.dateStyle = .none
    formatter.timeStyle = .short
    let text = formatter.string(from: time)
    if text.isEmpty { fail(job.label, "no time format for the locale \(job.appleLocale)") }
    return text
}

// --- Marketing copy typesetting ---------------------------------------------
// The copy is typeset line by line with Core Text, which shapes Arabic and the Indic
// scripts and breaks CJK text between characters. Doing the lines ourselves lets us
// check each line's real width, ink extent, fonts and contrast before it is drawn.

// The system UI font (SF Pro: Latin, Greek, Cyrillic) leads. The locale's script
// font is put at the head of its cascade list, so Arabic, Bengali, Devanagari,
// Gurmukhi and the right Han variant (Japanese, Korean, Simplified or Traditional
// Chinese) come from the font we name and not from the Mac's language settings.
func captionFont(_ job: Job, size: CGFloat, weight: Double) -> CTFont {
    let ui = CTFontCreateUIFontForLanguage(.system, size, nil) ?? CTFontCreateWithName("Helvetica" as CFString, size, nil)
    let weightTrait = CTFontDescriptorCreateWithAttributes([kCTFontTraitsAttribute: [kCTFontWeightTrait: weight]] as CFDictionary)
    let base = CTFontCreateCopyWithAttributes(ui, size, nil, weightTrait)
    if job.scriptFonts.isEmpty { return base }
    var cascade: [CTFontDescriptor] = []
    for family in job.scriptFonts {
        let wanted = CTFontDescriptorCreateWithAttributes([
            kCTFontFamilyNameAttribute: family,
            kCTFontTraitsAttribute: [kCTFontWeightTrait: weight],
        ] as CFDictionary)
        let face = CTFontCreateWithFontDescriptor(wanted, size, nil)
        // Core Text answers an unknown family with Helvetica and no error.
        guard (CTFontCopyFamilyName(face) as String) == family else {
            fail(job.label, "font family \(family) is not installed (Core Text gave \(CTFontCopyPostScriptName(face) as String))")
        }
        cascade.append(CTFontCopyFontDescriptor(face))
    }
    let withCascade = CTFontDescriptorCreateCopyWithAttributes(
        CTFontCopyFontDescriptor(base), [kCTFontCascadeListAttribute: cascade] as CFDictionary)
    return CTFontCreateWithFontDescriptor(withCascade, size, nil)
}

struct CaptionLine {
    let line: CTLine
    let text: String
    let advance: CGFloat       // typographic width, trailing space included
    let visibleWidth: CGFloat  // without the trailing space
    let ascent: CGFloat
    let descent: CGFloat
    let leading: CGFloat
}

struct FittedCaption {
    let size: CGFloat
    let lines: [CaptionLine]
    var height: CGFloat {
        var total: CGFloat = 0
        for (i, l) in lines.enumerated() {
            total += l.ascent + l.descent + (i < lines.count - 1 ? l.leading : 0)
        }
        return ceil(total)
    }
}

func isSpaceOrHyphen(_ unit: unichar) -> Bool {
    if unit == 0x2D || unit == 0x2010 || unit == 0x2013 || unit == 0x2014 { return true }
    guard let scalar = UnicodeScalar(unit) else { return false }
    return scalar.properties.isWhitespace
}

// Japanese and Chinese text has no spaces and may break between any two characters
// (kana, CJK punctuation, ideographs, full-width forms).
func isIdeographic(_ unit: unichar) -> Bool {
    (0x3000...0x30FF).contains(unit) || (0x3400...0x9FFF).contains(unit)
        || (0xF900...0xFAFF).contains(unit) || (0xFF00...0xFFEF).contains(unit)
}

// A break between two characters is inside a token ("Mb/s", "Gb/s", a word) unless
// the line ends at a space or hyphen, or the text is ideographic.
func breaksInsideToken(_ before: unichar, _ after: unichar) -> Bool {
    !isSpaceOrHyphen(before) && !isSpaceOrHyphen(after) && !isIdeographic(before) && !isIdeographic(after)
}

func typesetCaption(_ job: Job, _ text: String, size: CGFloat, weight: Double, color col: CGColor,
                    width: CGFloat) -> (lines: [CaptionLine], brokeInsideToken: Bool) {
    var direction: CTWritingDirection = job.rtl ? .rightToLeft : .leftToRight
    let paragraph = withUnsafeBytes(of: &direction) { raw -> CTParagraphStyle in
        let settings = [CTParagraphStyleSetting(spec: .baseWritingDirection, valueSize: MemoryLayout<CTWritingDirection>.size, value: raw.baseAddress!)]
        return CTParagraphStyleCreate(settings, settings.count)
    }
    let attributed = NSMutableAttributedString(string: text, attributes: [
        NSAttributedString.Key(kCTFontAttributeName as String): captionFont(job, size: size, weight: weight),
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): col,
        NSAttributedString.Key(kCTParagraphStyleAttributeName as String): paragraph,
    ])
    if job.rtl {
        // In a right-to-left line a bare "20 Gb/s" is reordered to read "Gb/s 20".
        // Each Latin run (words, numbers and units such as "Mb/s", with the single
        // spaces between them) is set as one left-to-right embedding instead.
        let latinRun = try! NSRegularExpression(pattern: "[A-Za-z0-9][A-Za-z0-9/-]*(?: [A-Za-z0-9][A-Za-z0-9/-]*)*")
        for match in latinRun.matches(in: text, range: NSRange(location: 0, length: (text as NSString).length)) {
            attributed.addAttribute(NSAttributedString.Key(kCTWritingDirectionAttributeName as String),
                                    value: [NSNumber(value: CTWritingDirection.leftToRight.rawValue)], range: match.range)
        }
    }
    let typesetter = CTTypesetterCreateWithAttributedString(attributed as CFAttributedString)
    let units = Array(text.utf16)
    var lines: [CaptionLine] = []
    var brokeInsideToken = false
    var start = 0
    while start < units.count {
        let count = CTTypesetterSuggestLineBreak(typesetter, start, Double(width))
        if count <= 0 { fail(job.label, "Core Text could not break the line at character \(start) of: \(text)") }
        let line = CTTypesetterCreateLine(typesetter, CFRange(location: start, length: count))
        var ascent: CGFloat = 0, descent: CGFloat = 0, leading: CGFloat = 0
        let advance = CGFloat(CTLineGetTypographicBounds(line, &ascent, &descent, &leading))
        lines.append(CaptionLine(
            line: line,
            text: (text as NSString).substring(with: NSRange(location: start, length: count)),
            advance: advance,
            visibleWidth: advance - CGFloat(CTLineGetTrailingWhitespaceWidth(line)),
            ascent: ascent, descent: descent, leading: leading
        ))
        let end = start + count
        if end < units.count, breaksInsideToken(units[end - 1], units[end]) { brokeInsideToken = true }
        start = end
    }
    return (lines, brokeInsideToken)
}

// The largest size from `preferredSize` down to `minimumSize` (in steps of 2 px) at
// which the copy wraps in at most `maximumLines` lines, every line fits the column and
// no word or unit such as "Mb/s" is split. Text is never broken to make it fit: the
// size shrinks instead, and a caption that still does not fit stops the run. Once the
// line count is known the text is balanced: wrapped at the narrowest width that keeps
// that count, so the last line is not left with one word or one character.
func fitCaption(_ job: Job, _ text: String, role: String, preferredSize: CGFloat, minimumSize: CGFloat,
                maximumLines: Int, weight: Double, color col: CGColor, width: CGFloat) -> FittedCaption {
    if text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { fail(job.label, "\(role) is empty") }
    var size = preferredSize
    while size >= minimumSize {
        let greedy = typesetCaption(job, text, size: size, weight: weight, color: col, width: width)
        if greedy.lines.count <= maximumLines, !greedy.brokeInsideToken, greedy.lines.allSatisfy({ $0.visibleWidth <= width }) {
            var best = greedy.lines
            var narrow: CGFloat = 0, wide = width
            if greedy.lines.count > 1 { narrow = width / CGFloat(greedy.lines.count) }
            while greedy.lines.count > 1, wide - narrow > 2 {
                let middle = (narrow + wide) / 2
                let trial = typesetCaption(job, text, size: size, weight: weight, color: col, width: middle)
                if trial.lines.count == greedy.lines.count, !trial.brokeInsideToken {
                    best = trial.lines
                    wide = middle
                } else {
                    narrow = middle
                }
            }
            return FittedCaption(size: size, lines: best)
        }
        size -= 2
    }
    fail(job.label, "\(role) does not fit a \(Int(width)) px column in \(maximumLines) lines at \(Int(minimumSize)) px or larger: \(text)")
}

// WCAG relative luminance of an sRGB colour.
func luminance(_ r: Double, _ g: Double, _ b: Double) -> Double {
    func lin(_ c: Double) -> Double { c <= 0.03928 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4) }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

// A copy of the picture's pixels (RGBX, top row first) taken before any text is drawn,
// so a line's contrast is measured against the wallpaper and not against the lines
// drawn above it.
func snapshot(_ ctx: CGContext) -> [UInt8] {
    guard let data = ctx.data?.assumingMemoryBound(to: UInt8.self) else { return [] }
    return Array(UnsafeBufferPointer(start: data, count: ctx.bytesPerRow * H))
}

// The lowest WCAG contrast ratio between `text` (an opaque colour) and any pixel of
// `backdrop` in `rect` (bottom-left origin).
func worstContrast(_ backdrop: [UInt8], _ rect: CGRect, text: [Double]) -> Double {
    let data = backdrop
    let textLum = luminance(text[0], text[1], text[2])
    var worst = Double.infinity
    let x0 = max(0, Int(rect.minX.rounded(.down))), x1 = min(W - 1, Int(rect.maxX.rounded(.up)))
    let y0 = max(0, Int(rect.minY.rounded(.down))), y1 = min(H - 1, Int(rect.maxY.rounded(.up)))
    for y in stride(from: y0, through: y1, by: 2) {
        let row = (H - 1 - y) * W * 4
        for x in stride(from: x0, through: x1, by: 2) {
            let p = row + x * 4
            let bg = luminance(Double(data[p]) / 255, Double(data[p + 1]) / 255, Double(data[p + 2]) / 255)
            let ratio = (max(bg, textLum) + 0.05) / (min(bg, textLum) + 0.05)
            if ratio < worst { worst = ratio }
        }
    }
    return worst
}

// Draws the lines top-down from `topY`, aligned to the column's reading edge (left, or
// right when mirrored). Stops the run if any line's ink leaves the column, any character
// has no glyph (it would show as a box or a blank), or the text contrasts less than
// `minContrast` with the picture behind it. Returns a report of what was drawn.
func drawCaption(_ ctx: CGContext, _ backdrop: [UInt8], _ job: Job, _ caption: FittedCaption, role: String, color: [Double], topY: CGFloat,
                 colLeft: CGFloat, colRight: CGFloat, minContrast: Double) -> [String: Any] {
    var baseline = topY
    var lineReports: [[String: Any]] = []
    var lowestContrast = Double.infinity
    let cgColor = rgba(color[0], color[1], color[2], 1)
    for (i, l) in caption.lines.enumerated() {
        baseline -= (i == 0 ? l.ascent : caption.lines[i - 1].descent + caption.lines[i - 1].leading + l.ascent)
        // With a right-to-left base direction the trailing space of a line sits at its
        // left end, so the visible text meets the right edge exactly.
        let x = job.rtl ? colRight - l.advance : colLeft
        ctx.textPosition = .zero
        let bounds = CTLineGetImageBounds(l.line, ctx)
        let inkMinX = x + bounds.minX, inkMaxX = x + bounds.maxX
        let tolerance: CGFloat = 4
        if inkMinX < colLeft - tolerance || inkMaxX > colRight + tolerance {
            fail(job.label, "\(role) line \(i + 1) ink spans \(Int(inkMinX))...\(Int(inkMaxX)), outside the column \(Int(colLeft))...\(Int(colRight)): \(l.text)")
        }

        var fontNames: [String] = []
        let units = Array(l.text.utf16)
        let lineStart = CTLineGetStringRange(l.line).location
        for run in CTLineGetGlyphRuns(l.line) as! [CTRun] {
            let attributes = CTRunGetAttributes(run) as NSDictionary
            let font = attributes[kCTFontAttributeName as String] as! CTFont
            let name = CTFontCopyPostScriptName(font) as String
            if !fontNames.contains(name) { fontNames.append(name) }
            var glyphs = [CGGlyph](repeating: 0, count: CTRunGetGlyphCount(run))
            var indices = [CFIndex](repeating: 0, count: glyphs.count)
            CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &glyphs)
            CTRunGetStringIndices(run, CFRange(location: 0, length: 0), &indices)
            for (glyph, index) in zip(glyphs, indices) where glyph == 0 || name.contains("LastResort") {
                let unit = units[index - lineStart]
                // Zero-width joiners and similar format characters have no glyph by design.
                if let scalar = UnicodeScalar(unit), scalar.properties.generalCategory == .format { continue }
                fail(job.label, "\(role) has no glyph for U+\(String(unit, radix: 16, uppercase: true)) in \(name): \(l.text)")
            }
        }

        let inkRect = CGRect(x: inkMinX - 6, y: baseline + bounds.minY - 6,
                             width: inkMaxX - inkMinX + 12, height: bounds.height + 12)
        let contrast = worstContrast(backdrop, inkRect, text: color)
        if contrast < minContrast {
            fail(job.label, String(format: "%@ %@ line %d has contrast %.2f:1 with the wallpaper behind it (x %d...%d, y %d...%d), under %.1f:1: %@",
                                   job.style, role, i + 1, contrast, Int(inkRect.minX), Int(inkRect.maxX), Int(inkRect.minY), Int(inkRect.maxY), minContrast, l.text))
        }
        lowestContrast = min(lowestContrast, contrast)

        ctx.setFillColor(cgColor)
        ctx.textPosition = CGPoint(x: x, y: baseline)
        CTLineDraw(l.line, ctx)
        lineReports.append([
            "text": l.text.trimmingCharacters(in: .whitespaces),
            "inkMinX": inkMinX, "inkMaxX": inkMaxX,
            "inkMinY": baseline + bounds.minY, "inkMaxY": baseline + bounds.maxY,
            "fonts": fontNames,
        ])
    }
    return ["size": caption.size, "lines": lineReports, "minContrast": (lowestContrast * 100).rounded() / 100]
}

func render(_ job: Job) {
    guard job.style == "light" || job.style == "dark" else { fail(job.label, "style must be light or dark, not \(job.style)") }
    guard let shot = loadImage(job.src) else { fail(job.label, "cannot load the capture \(job.src)") }
    let isDark = job.style == "dark"
    let rtl = job.rtl
    // +1 reads left to right, -1 mirrors every horizontal position.
    let dir: CGFloat = rtl ? -1 : 1

    // The capture is transparent outside its content and has a tall transparent title
    // band on top. Keep the full width and trim the top band to the side padding.
    let content = opaqueBounds(shot)
    let sidePad = content.minX
    let cropTop = max(0, content.minY - sidePad)
    let cropBottom = min(CGFloat(shot.height), content.maxY + sidePad)
    let cropRect = CGRect(x: 0, y: cropTop, width: CGFloat(shot.width), height: cropBottom - cropTop)
    let cropped = shot.cropping(to: cropRect) ?? shot

    // An opaque RGB buffer: the picture is a photo of a screen, with no transparency.
    guard let ctx = CGContext(
        data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4,
        space: cs, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
    ) else { fail(job.label, "cannot create the drawing context") }

    drawWallpaper(ctx, dark: isDark)

    // --- Menu bar ---
    let barMidY = CGFloat(H) - menuBarH / 2
    let barText = isDark ? rgba(1, 1, 1, 0.92) : rgba(0.10, 0.11, 0.13, 0.92)
    let chrome = isDark ? rgba(0.10, 0.10, 0.12, 1) : rgba(0.97, 0.97, 0.98, 1)
    ctx.setFillColor(isDark ? rgba(0, 0, 0, 0.34) : rgba(1, 1, 1, 0.62))
    ctx.fill(CGRect(x: 0, y: CGFloat(H) - menuBarH, width: CGFloat(W), height: menuBarH))
    ctx.setFillColor(isDark ? rgba(1, 1, 1, 0.08) : rgba(0, 0, 0, 0.08))
    ctx.fill(CGRect(x: 0, y: CGFloat(H) - menuBarH, width: CGFloat(W), height: 1))

    // Apple menu, at the reading start of the bar (right when mirrored).
    drawText(ctx, job.label, "\u{F8FF}", size: 32, weight: 0.0, color: barText,
             edgeX: rtl ? CGFloat(W) - 56 : 56, midY: barMidY, fromLeft: !rtl)

    // System status cluster at the far end of the bar: clock, battery, control centre.
    let clock = clockText(job)
    let timeInnerEdge = drawText(ctx, job.label, clock, size: 28, weight: 0.30, color: barText,
                                 edgeX: rtl ? 56 : CGFloat(W) - 56, midY: barMidY, fromLeft: rtl)

    let batteryCX = timeInnerEdge - dir * 58
    do {
        let bw: CGFloat = 44, bh: CGFloat = 20
        let body = CGRect(x: batteryCX - bw / 2, y: barMidY - bh / 2, width: bw, height: bh)
        ctx.addPath(roundedPath(body, 5)); ctx.setStrokeColor(barText); ctx.setLineWidth(2.5); ctx.strokePath()
        let fill = CGRect(x: body.minX + 4, y: body.minY + 4, width: (bw - 8) * 0.7, height: bh - 8)
        ctx.addPath(roundedPath(fill, 2)); ctx.setFillColor(barText); ctx.fillPath()
        ctx.fill(CGRect(x: body.maxX + 1, y: barMidY - 5, width: 3.5, height: 10))
    }

    let ccCX = batteryCX - dir * 64
    do {
        let pw: CGFloat = 32, ph: CGFloat = 11, gap: CGFloat = 4
        for i in 0..<2 {
            let y = i == 0 ? barMidY + gap / 2 : barMidY - gap / 2 - ph
            let r = CGRect(x: ccCX - pw / 2, y: y, width: pw, height: ph)
            ctx.addPath(roundedPath(r, ph / 2)); ctx.setStrokeColor(barText); ctx.setLineWidth(2); ctx.strokePath()
            let knobX = i == 0 ? r.maxX - ph / 2 : r.minX + ph / 2
            ctx.addPath(CGPath(ellipseIn: CGRect(x: knobX - (ph - 5) / 2, y: y + 2.5, width: ph - 5, height: ph - 5), transform: nil))
            ctx.setFillColor(barText); ctx.fillPath()
        }
    }

    // PlugScope status item, highlighted as if just clicked.
    let glyphCX = CGFloat(W) * (rtl ? 0.20 : 0.80)
    do {
        let hlW: CGFloat = 56, hlH: CGFloat = menuBarH - 12
        ctx.addPath(roundedPath(CGRect(x: glyphCX - hlW / 2, y: barMidY - hlH / 2, width: hlW, height: hlH), 10))
        ctx.setFillColor(isDark ? rgba(1, 1, 1, 0.16) : rgba(0, 0, 0, 0.10)); ctx.fillPath()
        guard let glyph = tintedPDFGlyph(path: job.menuIcon, maxSize: CGSize(width: 36, height: 36), tint: barText) else {
            fail(job.label, "cannot load the menu-bar icon \(job.menuIcon)")
        }
        let gw = CGFloat(glyph.width), gh = CGFloat(glyph.height)
        ctx.draw(glyph, in: CGRect(x: glyphCX - gw / 2, y: barMidY - gh / 2, width: gw, height: gh))
    }

    // --- Popover ---
    // A 480 x 860 pt window at the display's default scaling (1470 pt wide screen on
    // 2560 px) is about 836 x 1498 px, so the popover is drawn at the size it would have.
    let notchGap: CGFloat = 12
    let popTop = CGFloat(H) - menuBarH - notchGap
    let popH: CGFloat = 1498
    let scale = popH / CGFloat(cropped.height)
    let popW = CGFloat(cropped.width) * scale
    let popRect = CGRect(x: glyphCX - popW / 2, y: popTop - popH, width: popW, height: popH)
    if popRect.minX < 0 || popRect.maxX > CGFloat(W) || popRect.minY < 0 {
        fail(job.label, "the popover \(Int(popRect.minX))...\(Int(popRect.maxX)) x \(Int(popRect.minY)) leaves the screen")
    }
    let radius: CGFloat = 40

    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -22), blur: 70, color: rgba(0, 0, 0, isDark ? 0.55 : 0.32))
    ctx.addPath(roundedPath(popRect, radius))
    ctx.setFillColor(chrome)
    ctx.fillPath()
    ctx.restoreGState()

    let arrowHalf: CGFloat = max(18, popW * 0.028)
    let arrow = CGMutablePath()
    arrow.move(to: CGPoint(x: glyphCX - arrowHalf, y: popTop + 1))
    arrow.addLine(to: CGPoint(x: glyphCX + arrowHalf, y: popTop + 1))
    arrow.addLine(to: CGPoint(x: glyphCX, y: CGFloat(H) - menuBarH - 2))
    arrow.closeSubpath()
    ctx.addPath(arrow); ctx.setFillColor(chrome); ctx.fillPath()

    ctx.saveGState()
    ctx.addPath(roundedPath(popRect, radius))
    ctx.clip()
    ctx.draw(cropped, in: popRect)
    ctx.restoreGState()

    ctx.addPath(roundedPath(popRect, radius))
    ctx.setStrokeColor(isDark ? rgba(1, 1, 1, 0.10) : rgba(0, 0, 0, 0.10))
    ctx.setLineWidth(2)
    ctx.strokePath()

    // --- Marketing copy (beside the popover) ---
    // Left of the popover; right of it when mirrored. The icon and the text start at the
    // column's reading edge (left, or right when mirrored), and the block is centred
    // vertically on the popover. Sizes are the App Store panel's, scaled from its 2880 px
    // canvas to this 2560 px one: a headline of about 3.9 % of the width.
    let columnMargin: CGFloat = 150
    let columnGap: CGFloat = 100
    let colLeft = rtl ? popRect.maxX + columnGap : columnMargin
    let colRight = rtl ? CGFloat(W) - columnMargin : popRect.minX - columnGap
    let colW = colRight - colLeft
    if colW < 1000 { fail(job.label, "the copy column is only \(Int(colW)) px wide (popover \(Int(popRect.minX))...\(Int(popRect.maxX)))") }

    let headColor: [Double] = isDark ? [1, 1, 1] : [0.078, 0.102, 0.180]
    let subColor: [Double] = isDark ? [0.80, 0.85, 0.96] : [0.20, 0.25, 0.36]
    let headline = fitCaption(job, job.headline, role: "headline", preferredSize: 100, minimumSize: 72, maximumLines: 3,
                              weight: 0.30, color: rgba(headColor[0], headColor[1], headColor[2], 1), width: colW)
    let subhead = fitCaption(job, job.subhead, role: "subheadline", preferredSize: 46, minimumSize: 38, maximumLines: 3,
                             weight: 0.20, color: rgba(subColor[0], subColor[1], subColor[2], 1), width: colW)
    let interGap: CGFloat = 24
    let iconSize: CGFloat = 150
    let iconGap: CGFloat = 40
    let blockH = iconSize + iconGap + headline.height + interGap + subhead.height
    let deskH = CGFloat(H) - menuBarH
    if blockH > deskH - 200 { fail(job.label, "the copy block is \(Int(blockH)) px tall, more than the \(Int(deskH - 200)) px available") }
    var top = popRect.midY + blockH / 2
    let blockTop = top

    guard let appIcon = loadImage(job.icon) else { fail(job.label, "cannot load the app icon \(job.icon)") }
    let iconRect = CGRect(x: rtl ? colRight - iconSize : colLeft, y: top - iconSize, width: iconSize, height: iconSize)
    ctx.saveGState()
    if isDark {
        // A soft white glow on the dark desktop.
        ctx.setShadow(offset: .zero, blur: 44, color: rgba(1, 1, 1, 0.28))
    } else {
        // A soft drop shadow on the light one.
        ctx.setShadow(offset: CGSize(width: 0, height: -12), blur: 36, color: rgba(0.10, 0.15, 0.30, 0.30))
    }
    ctx.draw(appIcon, in: iconRect)
    ctx.restoreGState()
    top -= iconSize + iconGap
    let backdrop = snapshot(ctx)

    let headlineReport = drawCaption(ctx, backdrop, job, headline, role: "headline", color: headColor, topY: top,
                                     colLeft: colLeft, colRight: colRight, minContrast: 4.5)
    top -= headline.height + interGap
    let subheadReport = drawCaption(ctx, backdrop, job, subhead, role: "subheadline", color: subColor, topY: top,
                                    colLeft: colLeft, colRight: colRight, minContrast: 4.5)
    let blockBottom = top - subhead.height
    if blockBottom < 80 || blockTop > CGFloat(H) - menuBarH - 80 {
        fail(job.label, "the copy block \(Int(blockBottom))...\(Int(blockTop)) is too close to the menu bar or the screen edge")
    }

    let report: [String: Any] = [
        "label": job.label, "style": job.style, "rtl": rtl,
        "column": ["left": colLeft, "right": colRight],
        "popover": ["minX": popRect.minX, "maxX": popRect.maxX],
        "icon": ["minX": iconRect.minX, "maxX": iconRect.maxX, "minY": iconRect.minY, "maxY": iconRect.maxY],
        "block": ["minY": blockBottom, "maxY": blockTop],
        "headline": headlineReport, "subheadline": subheadReport, "clock": clock,
    ]

    guard let result = ctx.makeImage() else { fail(job.label, "cannot render the image") }
    guard let dst = CGImageDestinationCreateWithURL(
        URL(fileURLWithPath: job.dst) as CFURL, UTType.png.identifier as CFString, 1, nil
    ) else { fail(job.label, "cannot open the output file \(job.dst)") }
    CGImageDestinationAddImage(dst, result, nil)
    if !CGImageDestinationFinalize(dst) { fail(job.label, "cannot write the output file \(job.dst)") }
    let reportData = try! JSONSerialization.data(withJSONObject: report, options: [.sortedKeys])
    print("REPORT " + String(data: reportData, encoding: .utf8)!)
}

let arguments = CommandLine.arguments
if arguments.count != 2 { fail("make-screens", "usage: swift make-screens.swift <jobs.json>") }
let jobsData: Data
do { jobsData = try Data(contentsOf: URL(fileURLWithPath: arguments[1])) }
catch { fail("make-screens", "cannot read \(arguments[1]): \(error)") }
let jobs: [Job]
do { jobs = try JSONDecoder().decode([Job].self, from: jobsData) }
catch { fail("make-screens", "\(arguments[1]) is not a valid jobs file: \(error)") }
for job in jobs { render(job) }
