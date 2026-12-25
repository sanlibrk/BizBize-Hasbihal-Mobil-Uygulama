package expo.modules.bizphotoeditor

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/** Android Canvas implementation of the same bounded, local JPEG renderer used on iOS. */
class BizPhotoEditorModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BizPhotoEditor")
    // View-once is intentionally disabled in the approved Spark release on all devices.
    Function("supportsOncePhoto") { _: String -> false }
    Function("cancelOncePhoto") { _: String -> }
    AsyncFunction("render") { input: String, ratio: Double, edge: Int, caption: String,
      placement: String, ink: String, stickers: String, zoom: Double ->
      render(input, ratio, edge, caption, placement, ink, stickers, zoom)
    }
  }

  private fun bitmap(input: String, maxBytes: Int, maxEdge: Int, png: Boolean = false): Bitmap {
    require(input.length <= (maxBytes * 4 / 3 + 8))
    val bytes = Base64.decode(input, Base64.NO_WRAP)
    require(bytes.size in 16..maxBytes)
    if (png) require(bytes.take(8).map { it.toInt() and 255 } == listOf(137,80,78,71,13,10,26,10))
    else require((bytes[0].toInt() and 255) == 255 && (bytes[1].toInt() and 255) == 216)
    val info = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, info)
    require(info.outWidth in 1..maxEdge && info.outHeight in 1..maxEdge)
    return requireNotNull(BitmapFactory.decodeByteArray(bytes, 0, bytes.size))
  }

  private fun render(input: String, ratio: Double, edge: Int, caption: String, placement: String,
    ink: String, stickers: String, zoom: Double): String {
    require(input.length <= 160000 && caption.length <= 120 && ink.length <= 70000 && stickers.length <= 1710000)
    require(ratio in listOf(0.0, .75, 1.0, 4.0/3.0) && zoom in listOf(1.0,1.25,1.6))
    require(edge in listOf(192,224,320,448,480,720,1024) && placement in listOf("top","center","bottom"))
    val strokes = JSONArray(ink)
    val payload = JSONObject(stickers)
    val placements = payload.getJSONArray("placements")
    val assets = payload.getJSONObject("arts")
    require(strokes.length() <= 24 && placements.length() <= 8 && assets.length() <= 8)
    val source = bitmap(input, 120000, 1024)
    val art = mutableMapOf<String, Bitmap>()
    var output: Bitmap? = null
    try {
      val sw = source.width.toDouble()
      val sh = source.height.toDouble()
      val cw = (if (ratio == 0.0) sw else min(sw, sh * ratio)) / zoom
      val ch = (if (ratio == 0.0) sh else min(sh, sw / ratio)) / zoom
      val scale = min(1.0, edge / max(cw,ch))
      val w = max(1, floor(cw*scale).toInt())
      val h = max(1, floor(ch*scale).toInt())
      val result = Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888)
      output = result
      val canvas = Canvas(result)
      canvas.drawColor(Color.WHITE)
      val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
      val x = (-(sw-cw)*scale/2).toFloat()
      val y = (-(sh-ch)*scale/2).toFloat()
      canvas.drawBitmap(source,null,RectF(x,y,x+(sw*scale).toFloat(),y+(sh*scale).toFloat()),paint)
      if (caption.isNotEmpty()) {
        val text = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
          textSize = max(8f,min(w,h)*0.065f)
          typeface = Typeface.DEFAULT_BOLD
          color = Color.WHITE
          setShadowLayer(max(1f,textSize*.055f),0f,0f,Color.BLACK)
        }
        val inset = w*.06f
        val band = max(1,(h*.4).toInt())
        val lines = max(1, (band/(text.textSize*1.2f)).toInt())
        val layout = StaticLayout.Builder.obtain(caption,0,caption.length,text,max(1,(w-inset*2).toInt()))
          .setAlignment(Layout.Alignment.ALIGN_CENTER).setEllipsize(android.text.TextUtils.TruncateAt.END)
          .setMaxLines(lines).setIncludePad(false).build()
        val top = when(placement) { "top" -> h*.06f; "center" -> (h-layout.height)/2f; else -> h*.94f-layout.height }
        canvas.save(); canvas.translate(inset,top); layout.draw(canvas); canvas.restore()
      }
      val colors = setOf("#000000","#FFFFFF","#FF416C","#2D7DFF","#23AD73","#F5BE23")
      for (i in 0 until strokes.length()) {
        val stroke = strokes.getJSONObject(i)
        val color = stroke.getString("color")
        val points = stroke.getJSONArray("points")
        require(color in colors && points.length() in 1..96)
        val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          this.color=Color.parseColor(color); strokeWidth=max(1f,min(w,h)*.009f)
          strokeCap=Paint.Cap.ROUND;strokeJoin=Paint.Join.ROUND;style=Paint.Style.STROKE
        }
        val path = Path()
        for (j in 0 until points.length()) {
          val point = points.getJSONObject(j)
          val px=point.getDouble("x");val py=point.getDouble("y")
          require(px in 0.0..1.0 && py in 0.0..1.0)
          val fx=(px*w).toFloat();val fy=(py*h).toFloat()
          if (j==0) {
            path.moveTo(fx,fy)
            if (points.length()==1) { pen.style=Paint.Style.FILL;canvas.drawCircle(fx,fy,pen.strokeWidth/2,pen) }
          } else path.lineTo(fx,fy)
        }
        if (points.length()>1) canvas.drawPath(path,pen)
      }
      for (i in 0 until placements.length()) {
        val p=placements.getJSONObject(i)
        val key=p.getString("art")
        val n=key.removePrefix("rt-").toIntOrNull()
        require(key in setOf("rex","teddy") || (n!=null && n in 1..112 && key=="rt-"+n.toString().padStart(2,'0')))
        val px=p.getDouble("x");val py=p.getDouble("y");val size=p.getDouble("scale")
        require(px in 0.0..1.0 && py in 0.0..1.0 && size in .12..0.55)
        val sticker=art.getOrPut(key) { bitmap(assets.getString(key),160000,512,true) }
        val factor=max(1.0,min(w,h)*size)/max(sticker.width,sticker.height)
        val sx=(sticker.width*factor).toFloat(); val sy=(sticker.height*factor).toFloat()
        val left=(w*px).toFloat()-sx/2f;val top=(h*py).toFloat()-sy/2f
        canvas.drawBitmap(sticker,null,RectF(left,top,left+sx,top+sy),paint)
      }
      for (quality in listOf(82,68,54,40,27,15)) {
        val bytes = ByteArrayOutputStream()
        if(result.compress(Bitmap.CompressFormat.JPEG,quality,bytes) && bytes.size() <= (if(edge==192) 40000 else 120000))
          return Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
      }
      throw IllegalArgumentException("Photo editor output too large")
    } finally {
      source.recycle(); output?.recycle(); art.values.forEach { it.recycle() }
    }
  }
}
