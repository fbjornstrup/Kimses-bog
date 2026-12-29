// A shallow relief built from the supplied cover. Coordinates are in cover pixels.
const hero = document.querySelector('.hero');
const art = hero.querySelector('.artwork');
const canvas = art.querySelector('canvas');
const toggle = hero.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function portrait(gl, image) {
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec3 point;
    uniform vec2 look;
    uniform float breath, zoom;
    varying vec2 uv;
    void main() {
      uv = point.xy;
      float depth = point.z;
      vec2 p = uv - vec2(.5,.4);
      // Turn around the back of the head, lifting the muzzle on the inhale.
      float yaw = look.x*.115;
      float pitch = look.y*.085;
      p.x = cos(yaw)*p.x + sin(yaw)*depth;
      p.y = cos(pitch)*p.y + sin(pitch)*depth - breath*.024*depth;
      p *= zoom + breath*.055*depth;
      gl_Position = vec4(p*vec2(2.,-2.)+vec2(0.,.2),0.,1.);
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform sampler2D cover;
    uniform vec2 look;
    uniform float breath;
    varying vec2 uv;
    void main() {
      vec2 pixel = vec2(uv.x*1024., 652.+uv.y*884.);
      vec2 eye = pixel - (pixel.x<512. ? vec2(263.,972.) : vec2(767.,974.));
      // Each upper lid slopes down towards the bridge of the nose.
      float inward = pixel.x<512. ? eye.x : -eye.x;
      float lid = -21. + inward*.44 + .004*inward*inward;
      float iris = (1.-smoothstep(41.,53.,length(eye)))*smoothstep(lid,lid+6.,eye.y);
      vec2 gaze = look*vec2(10.,6.);
      vec2 source = pixel - gaze*iris*(1.-smoothstep(16.,47.,length(eye)));
      vec3 fur = texture2D(cover,source/vec2(1024.,1536.)).rgb;
      vec2 light = uv-vec2(.5,.4)-look*vec2(.29,.18);
      fur *= .83 + .23*exp(-5.*dot(light,light));
      vec3 amber = fur*vec3(1.48,1.02,.37);
      float reflection = 1.-smoothstep(1.,4.,length(eye-gaze*.7+vec2(9.,10.)));
      amber += vec3(1.,.94,.76)*reflection*(.65+.25*breath);
      gl_FragColor = vec4(mix(fur,amber,iris),1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const vertices = [], indices = [], n = 72;
  for (let j=0; j<=n; j++) {
    for (let i=0; i<=n; i++) {
      const x=i/n, y=j/n;
      const mound=(cx,cy,w,h)=>Math.exp(-(((x-cx)/w)**2+((y-cy)/h)**2));
      const skull=.19*mound(.5,.36,.45,.52);
      const snout=.24*mound(.5,.76,.19,.26);
      const cheeks=.08*(mound(.25,.55,.18,.18)+mound(.75,.55,.18,.18));
      vertices.push(x,y,skull+snout+cheeks);
      if (i<n && j<n) {
        const a=j*(n+1)+i, b=a+n+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  const uniform=name=>gl.getUniformLocation(program,name);
  const look=uniform('look'), breath=uniform('breath'), zoom=uniform('zoom');
  return (x,y,t,scroll)=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(look,x,y);
    gl.uniform1f(breath,Math.sin(t*1.52));
    gl.uniform1f(zoom,1.04+.095*scroll+.012*Math.sin(t*1.52));
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}

let draw, visible=false, paused=false, frame=0, last=0, time=0;
let x=0, y=0, aimX=0, aimY=0, touched=-Infinity;
function animate(now) {
  frame=requestAnimationFrame(animate);
  if (now-last<32) return;
  const dt=Math.min(.07,(now-last)/1000);
  last=now;
  time+=dt;
  const focus=Math.max(0,Math.min(1,(now-touched-1200)/1300));
  const smooth=1-Math.exp(-dt*5);
  x+=(aimX*(1-focus)+Math.sin(time*.85)*.65*focus-x)*smooth;
  y+=(aimY*(1-focus)+Math.sin(time*.62)*.42*focus-y)*smooth;
  draw(x,y,time,Math.max(0,Math.min(1,scrollY/hero.offsetHeight)));
}
function update() {
  const run=visible && !paused && !reduced.matches && !document.hidden && !document.querySelector('dialog[open]');
  hero.classList.toggle('still',!run);
  toggle.hidden=reduced.matches || (!draw && !art.classList.contains('fallback'));
  canvas.hidden=reduced.matches || !draw;
  cancelAnimationFrame(frame);
  if (run && draw) frame=requestAnimationFrame(animate);
}
function aim(event) {
  const box=art.getBoundingClientRect();
  const limit=v=>Math.min(1,Math.max(-1,v));
  aimX=limit(((event.clientX-box.left)/box.width-.5)*2.5);
  aimY=limit(((event.clientY-box.top)/box.height-.37)*2.5);
  touched=performance.now();
}
hero.addEventListener('pointermove',aim,{passive:true});
hero.addEventListener('pointerdown',aim,{passive:true});
toggle.onclick=()=>{
  paused=!paused;
  toggle.classList.toggle('paused',paused);
  toggle.title=paused?'Resume animation':'Pause animation';
  toggle.setAttribute('aria-label',toggle.title);
  update();
};

function setup() {
  if (reduced.matches) return;
  try {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
    if (gl) draw=portrait(gl,document.querySelector('.volume img'));
  } catch (error) {
    console.warn('Using the still cover',error);
  }
  art.classList.toggle('fallback',!draw);
  update();
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  draw=null;
  art.classList.add('fallback');
  update();
});
canvas.addEventListener('webglcontextrestored',setup);
new ResizeObserver(()=>{
  const width=Math.min(1120,Math.round(art.clientWidth*devicePixelRatio));
  canvas.width=width;
  canvas.height=Math.round(width*art.clientHeight/art.clientWidth);
  if(draw&&!reduced.matches)draw(x,y,time,0);
}).observe(art);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  update();
}).observe(art);
document.addEventListener('visibilitychange',update);
const dialogs=new MutationObserver(update);
document.querySelectorAll('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
reduced.addEventListener('change',()=>{
  if (!reduced.matches && !draw) setup();
  update();
});
document.querySelector('.volume img').decode().then(setup).catch(()=>{toggle.hidden=true});
