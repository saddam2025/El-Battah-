// Video textures use their top row as v=0. Keep the last rendered buffer while seeking.
export class StackedRenderer {
  constructor(canvas, video) {
    this.canvas=canvas;this.video=video;
    const gl=canvas.getContext('webgl',{
      alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:false,
      antialias:false,depth:false,stencil:false,powerPreference:'low-power'
    });
    if(!gl) throw Error('WebGL unavailable');
    this.gl=gl;
    const shader=(type,source)=>{
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    };
    const vs=shader(gl.VERTEX_SHADER,`
      attribute vec2 position;
      varying vec2 uv;
      void main(){gl_Position=vec4(position,0.,1.);uv=vec2(position.x*.5+.5,.5-position.y*.5);}
    `);
    const fs=shader(gl.FRAGMENT_SHADER,`
      precision mediump float;
      uniform sampler2D image;
      varying vec2 uv;
      void main(){
        vec3 color=texture2D(image,vec2(uv.x,uv.y*.5)).rgb;
        float alpha=texture2D(image,vec2(uv.x,.5+uv.y*.5)).r;
        gl_FragColor=vec4(color,alpha);
      }
    `);
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);
    gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    this.program=program;gl.useProgram(program);
    this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);
    for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program,'image'),0);
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  draw() {
    const gl=this.gl;
    if(this.video.readyState<2 || gl.isContextLost()) return false;
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.video);
    gl.drawArrays(gl.TRIANGLES,0,6);
    return true;
  }
  destroy() {
    const gl=this.gl;
    gl.deleteTexture(this.texture);gl.deleteBuffer(this.buffer);gl.deleteProgram(this.program);
  }
}
