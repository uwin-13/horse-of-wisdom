import sys
from PIL import Image
out,cols,*f=sys.argv[1:];cols=int(cols);a=[Image.open(x).convert('RGB') for x in f];w=1440//cols;h=round(a[0].height*w/a[0].width);r=(len(a)+cols-1)//cols
o=Image.new('RGB',(w*cols,h*r));[o.paste(x.resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h)) for i,x in enumerate(a)];o.save(out)
