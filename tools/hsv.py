"""HSV helpers for tools/recolor-cards.py."""
import numpy as np

def rgb_to_hsv(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    mx=a.max(-1); mn=a.min(-1); d=mx-mn
    h=np.zeros_like(mx)
    m=d>1e-6
    rc=np.where(m,(mx-r)/np.where(m,d,1),0); gc=np.where(m,(mx-g)/np.where(m,d,1),0); bc=np.where(m,(mx-b)/np.where(m,d,1),0)
    h=np.where(r==mx,bc-gc,np.where(g==mx,2+rc-bc,4+gc-rc)); h=(h/6)%1; h=np.where(m,h,0)
    s=np.where(mx>1e-6,d/np.where(mx>1e-6,mx,1),0)
    return np.stack([h,s,mx],-1)

def hsv_to_rgb(a):
    h,s,v=a[...,0],a[...,1],a[...,2]
    i=np.floor(h*6).astype(int)%6; f=h*6-np.floor(h*6)
    p=v*(1-s); q=v*(1-s*f); t=v*(1-s*(1-f))
    out=np.zeros(a.shape)
    for k,(R,G,B) in enumerate([(v,t,p),(q,v,p),(p,v,t),(p,q,v),(t,p,v),(v,p,q)]):
        sel=i==k
        out[...,0]=np.where(sel,R,out[...,0]); out[...,1]=np.where(sel,G,out[...,1]); out[...,2]=np.where(sel,B,out[...,2])
    return out
