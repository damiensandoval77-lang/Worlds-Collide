"""Pack original UV color maps offline to avoid browser canvas work on every reload."""
import base64,io
from PIL import Image
def pack(textures):
    assert len(textures)==8
    output=[]
    for a in range(2):
        sheet=Image.new('RGBA',(2048,2048))
        for k,raw in enumerate(textures[a*4:a*4+4]):
            t=Image.open(io.BytesIO(base64.b64decode(raw))).convert('RGBA').resize((1008,1008),Image.Resampling.LANCZOS)
            x=(k%2)*1024+8;y=(k//2)*1024+8
            sheet.paste(t,(x,y))
            sheet.paste(t.crop((0,0,1008,1)).resize((1008,8)),(x,y-8));sheet.paste(t.crop((0,1007,1008,1008)).resize((1008,8)),(x,y+1008))
            sheet.paste(t.crop((0,0,1,1008)).resize((8,1008)),(x-8,y));sheet.paste(t.crop((1007,0,1008,1008)).resize((8,1008)),(x+1008,y))
            for dx in (-1,1):
                for dy in (-1,1):
                    sheet.paste(Image.new('RGBA',(8,8),t.getpixel((0 if dx<0 else 1007,0 if dy<0 else 1007))),(x+(-8 if dx<0 else 1008),y+(-8 if dy<0 else 1008)))
        out=io.BytesIO();sheet.save(out,'WEBP',quality=90,method=6);data=out.getvalue()
        assert Image.open(io.BytesIO(data)).size==(2048,2048)
        output.append(base64.b64encode(data).decode('ascii'))
    assert sum(map(len,output))<sum(map(len,textures))*.15
    return output
