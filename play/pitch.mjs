// World coordinates, batting ring, drift and bounce match the Android pitch.
export function makePitch(canvas) {
  const ctx = canvas.getContext('2d');
  const field = document.createElement('canvas');
  field.width = field.height = 720;
  const bg = field.getContext('2d');
  bg.scale(2, 2);
  const ink = '#173e40', cream = '#ffefc8';
  const sky = new Image();
  const box = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x,y,w,h); };
  function line(c,color,x,y,tx,ty,width) {
    c.strokeStyle=color; c.lineWidth=width; c.lineCap='round';
    c.beginPath(); c.moveTo(x,y); c.lineTo(tx,ty); c.stroke();
  }
  function poly(c,color,points) {
    c.fillStyle=color; c.beginPath(); c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fill();
  }
  function circle(c,color,x,y,r) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function paintField() {
    box(bg,'#edb782',0,0,360,360);
    if(sky.naturalWidth)bg.drawImage(sky,0,0,360,237);
    box(bg,'#ad654b',0,165,112,90); box(bg,ink,0,162,112,5);
    box(bg,ink,21,116,61,47); box(bg,'#213f3d',24,111,56,10); box(bg,ink,39,108,25,4);
    for(let n=0;n<4;n++)line(bg,'#52746b',24,125+n*9,79,125+n*9,2);
    box(bg,'#c5845e',115,178,79,78); box(bg,cream,112,175,82,5);
    box(bg,'#dbac79',193,181,91,72); box(bg,ink,190,180,94,4);
    line(bg,ink,189,146,189,183,3); line(bg,ink,278,145,278,183,3);
    line(bg,ink,189,146,232,156,1.4); line(bg,ink,232,156,278,146,1.4);
    for(const [x,y,color] of [[200,149,'#c35442'],[218,154,cream],[242,152,'#497776'],[259,150,'#dc9a40']]){
      poly(bg,color,[x,y,x+11,y+2,x+8,y+17,x-3,y+14]);
    }
    box(bg,'#a66249',291,113,69,138); box(bg,cream,288,109,72,6);
    box(bg,ink,305,130,38,40); box(bg,'#719791',309,135,30,30);
    line(bg,cream,324,135,324,165,2); line(bg,cream,309,149,339,149,2);
    for(const [x,y,label] of [[50,98,'6  TANK'],[152,154,'4  ROOF'],[234,129,'2  LINE'],[324,96,'W  GLASS']]){
      box(bg,ink,x-26,y-10,52,15); bg.fillStyle=cream; bg.textAlign='center';
      bg.font='bold 9px system-ui'; bg.fillText(label,x,y+1);
    }
    poly(bg,'#b87556',[0,230,360,210,360,360,0,360]);
    poly(bg,'#daa171',[0,240,360,220,360,360,0,360]);
    for(let n=0;n<5;n++)line(bg,'#cb916a',0,253+n*25,360,233+n*25,1);
    poly(bg,'#e7c492',[162,228,195,226,246,360,113,360]);
    line(bg,cream,131,328,224,328,2); line(bg,cream,157,242,201,240,1);
    for(let n=0;n<3;n++)line(bg,ink,146+4*n,315,146+4*n,339,2);
  }
  let previous = {phase:'idle'};
  paintField();
  sky.onload = () => { paintField(); draw(previous); };
  sky.src = 'valley.webp';
  function draw(frame) {
    previous=frame;
    const density=Math.min(window.devicePixelRatio||1,2);
    const w=Math.max(1,Math.round(canvas.clientWidth*density)),h=Math.max(1,Math.round(canvas.clientHeight*density));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.setTransform(w/360,0,0,h/360,0,0);
    const {phase,elapsed=0,ball,outcome,travel=760,follow=false}=frame;
    const u=Math.min(1,elapsed/travel);
    if(phase==='flight'&&follow){
      const z=1+.115*Math.sin(u*Math.PI/2),px=outcome==='6'?54:150,py=210-60*u;
      ctx.translate(px,py);ctx.scale(z,z);ctx.translate(-px,-py);
    }
    ctx.drawImage(field,0,0,360,360);
    const near=phase==='bowl'&&Math.abs(elapsed-ball.arrival)<145;
    ctx.strokeStyle=near?'#79faac':cream;ctx.lineWidth=2;ctx.beginPath();ctx.arc(181,294,12,0,Math.PI*2);ctx.stroke();
    let x,y,r;
    if(phase==='bowl'){
      const t=Math.min(1.22,elapsed/ball.arrival);
      x=181+(1-t)*(ball.bend*50+Math.sin(t*Math.PI)*25);
      y=207+87*t*t-Math.sin(t*Math.PI)*48;r=3+4*t;
      circle(ctx,'#735e48',x,216+t*88,2+4*t);
    }else if(phase==='flight'){
      const [dx,dy]=({'6':[51,128],'4':[150,174],'2':[232,154],'W':[324,149],'0':[174,344],'1':[112,225]})[outcome];
      x=181+(dx-181)*u;y=294+(dy-294)*u-(outcome==='0'?0:90)*Math.sin(Math.PI*u);r=7-3*u;
      if(follow&&u>.8)for(let i=0;i<8;i++){
        const a=i*Math.PI/4;line(ctx,cream,x+9*Math.cos(a),y+9*Math.sin(a),x+16*Math.cos(a),y+16*Math.sin(a),2);
      }
    }
    if(r){circle(ctx,'#a73125',x,y,r);line(ctx,cream,x-r*.5,y-r*.5,x+r*.5,y+r*.5,1);}
    ctx.save();ctx.translate(175,321);ctx.rotate((-30-(phase==='flight'?95*Math.max(0,1-elapsed/500):0))*Math.PI/180);
    line(ctx,ink,0,8,0,-15,4);box(ctx,ink,-6,-39,12,30);box(ctx,'#edbe78',-5,-38,10,27);box(ctx,'#c54e38',-5,-21,10,3);ctx.restore();
  }
  return draw;
}
