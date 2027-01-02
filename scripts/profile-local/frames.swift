import Foundation
import AVFoundation
import AppKit
import CoreVideo

// Encode real browser checkpoints as a silent, captioned H.264 walkthrough.
let args=CommandLine.arguments
let output=URL(fileURLWithPath:args[1])
let source=URL(fileURLWithPath:args[2])
let width=1440, height=960
let files=try FileManager.default.contentsOfDirectory(at:source,includingPropertiesForKeys:nil).filter{$0.pathExtension=="jpg"}.sorted{$0.lastPathComponent<$1.lastPathComponent}
guard files.count>0 else {fatalError("No frames")}
let writer=try AVAssetWriter(outputURL:output,fileType:.mp4)
let settings:[String:Any]=[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:width,AVVideoHeightKey:height,AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:4000000,AVVideoMaxKeyFrameIntervalKey:24]]
let input=AVAssetWriterInput(mediaType:.video,outputSettings:settings)
let attrs:[String:Any]=[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:width,kCVPixelBufferHeightKey as String:height]
let adapter=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:attrs)
writer.add(input)
guard writer.startWriting() else {throw writer.error!}
writer.startSession(atSourceTime:.zero)
var tick:Int64=0
for file in files {
 try autoreleasepool {
  let data=try Data(contentsOf:file)
  guard let image=NSBitmapImageRep(data:data)?.cgImage, let pool=adapter.pixelBufferPool else {throw NSError(domain:"Missing image or encoder",code:1)}
  var out:CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil,pool,&out)
  let buf=out!
  CVPixelBufferLockBaseAddress(buf,[])
  let c=CGContext(data:CVPixelBufferGetBaseAddress(buf),width:width,height:height,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(buf),space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue|CGBitmapInfo.byteOrder32Little.rawValue)!
  c.draw(image,in:CGRect(x:0,y:0,width:width,height:height))
  CVPixelBufferUnlockBaseAddress(buf,[])
  let duration=Int64(file.deletingPathExtension().lastPathComponent.split(separator:"-").last!) ?? 32
  for index in [tick,tick+duration-1] {
   let deadline=Date().addingTimeInterval(15)
   while !input.isReadyForMoreMediaData && writer.status == .writing && Date()<deadline {Thread.sleep(forTimeInterval:0.02)}
   guard adapter.append(buf,withPresentationTime:CMTime(value:index,timescale:10)) else{throw writer.error ?? NSError(domain:"Encode",code:2)}
  }
  tick+=duration
 }
}
writer.endSession(atSourceTime:CMTime(value:tick,timescale:10))
input.markAsFinished()
let done=DispatchSemaphore(value:0)
writer.finishWriting{done.signal()}
done.wait()
if writer.status != .completed {throw writer.error ?? NSError(domain:"Finalize",code:3)}
print("Encoded \(files.count) checkpoints · \(Double(tick)/10) seconds")
