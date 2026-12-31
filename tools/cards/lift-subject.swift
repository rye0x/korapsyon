// Lifts the subject off its background with the macOS Vision framework.
//   swift tools/cards/lift-subject.swift <out-dir> <image>...
// Writes <name>.png with a transparent background, at the source size.
import AppKit
import CoreImage
import Vision

let out = CommandLine.arguments[1]
let context = CIContext()
var failures = 0
for path in CommandLine.arguments.dropFirst(2) {
	let url = URL(fileURLWithPath: path)
	let name = url.deletingPathExtension().lastPathComponent
	let handler = VNImageRequestHandler(url: url)
	let request = VNGenerateForegroundInstanceMaskRequest()
	do {
		try handler.perform([request])
		guard let result = request.results?.first else { print("none", name); failures += 1; continue }
		let buffer = try result.generateMaskedImage(ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false)
		let image = CIImage(cvPixelBuffer: buffer)
		try context.writePNGRepresentation(of: image, to: URL(fileURLWithPath: "\(out)/\(name).png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
		print("ok", name, result.allInstances.count)
	} catch { print("fail", name, error.localizedDescription); failures += 1 }
}
// Stop the build, or the set would come out with cards missing.
if failures > 0 { exit(1) }
