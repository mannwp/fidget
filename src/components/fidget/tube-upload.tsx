"use client";
import { useEffect, useRef, useState } from "react";
import { clamp, spring, useLoop, type Spring } from "@/lib/fidget";
import { shade } from "@/lib/fidget-gl";

export interface TubeUploadProps {
  /** What to send, on the button. Default "Choose a file". */
  label?: string;
  /** Sends the file. Call `report` with 0 to 1 as it goes. Reject and the capsule comes back. */
  onSend: (file: File, report: (share: number) => void) => Promise<unknown>;
  /** File types to take, as in `<input accept>`. Others come back when they are dropped. Check again on the server. */
  accept?: string;
  /** The words for a file that arrived and one that came back. Default "Delivered" and "It came back. Try again". */
  words?: [string, string];
  /** Colour of the felt on the capsule, as "#rrggbb". Default a dull red. */
  capsule?: string;
  disabled?: boolean;
  className?: string;
}

/** What the file dialog does with `accept`, for files that are dropped. */
const fits = (f: File, accept = "") => {
  const types = accept.toLowerCase().split(",").map((t) => t.trim()).filter(Boolean);
  const [name, type] = [f.name.toLowerCase(), f.type.toLowerCase()];
  return !types.length || types.some((t) => (t[0] === "." ? name.endsWith(t) : t.endsWith("/*") ? type.startsWith(t.slice(0, -1)) : t === "*" || type === t));
};

type State = "ready" | "sending" | "sent" | "back";

/** A file upload by pneumatic tube. The capsule is as far along as the upload is. */
export function TubeUpload({ label = "Choose a file", onSend, accept, words = ["Delivered", "It came back. Try again"], capsule = "#a8331f", disabled, className }: TubeUploadProps) {
  const [state, setState] = useState<State>("ready");
  const [file, setFile] = useState("");
  const [share, setShare] = useState(0);
  const [over, setOver] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const at = useRef<Spring>({ x: 0, v: 0 });
  const dip = useRef<Spring>({ x: 0, v: 0 });
  const run = useRef(0);
  const busy = state === "sending";
  useEffect(() => () => void run.current++, []);

  useLoop(
    root,
    (dt) => {
      // Air pushes evenly, so the capsule is quick to follow and stops against a cushion.
      const a = spring(at.current, state === "sent" ? 1 : busy ? clamp(share, 0, 1) * 0.94 + 0.03 : 0, 38, 11, dt, 0.0004);
      return spring(dip.current, over ? 1 : 0, 240, 17, dt) || a;
    },
    () => {
      const c = canvas.current;
      // With a file held over it, the capsule comes down to the mouth to be loaded.
      if (c) root.current?.toggleAttribute("data-flat", !shade(c, FRAG, { at: clamp(at.current.x, 0, 1), dip: dip.current.x, smear: clamp(at.current.v * 12, -14, 14), felt: [1, 3, 5].map((k) => parseInt(capsule.slice(k, k + 2), 16) / 255) }));
    },
  );

  const send = async (f: File | undefined) => {
    if (!f || busy || disabled) return;
    const mine = ++run.current;
    setFile(f.name);
    setShare(0);
    setState("sending");
    const live = () => mine === run.current;
    try {
      await onSend(f, (s) => live() && setShare(clamp(s || 0, 0, 1)));
      if (live()) setState("sent");
    } catch {
      if (live()) setState("back");
    }
  };
  const said = busy ? `Sending ${file}` : state === "sent" ? `${words[0]}: ${file}` : state === "back" ? words[1] : "";
  return (
    <div
      ref={root}
      className={`fg-tube ${className ?? ""}`}
      data-state={state}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        // Refused here, or the browser may open the file in place of the page.
        e.preventDefault();
        if (busy || disabled) e.dataTransfer.dropEffect = "none";
        else setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files[0];
        if (busy || disabled || !f) return;
        if (fits(f, accept)) send(f);
        else setState("back");
      }}
    >
      <style href="fg-tube" precedence="fidget">{css}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <label data-busy={busy || disabled || undefined}>
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          aria-disabled={busy || undefined}
          onClick={(e) => busy && e.preventDefault()}
          onChange={(e) => {
            send(e.target.files?.[0]);
            // Choosing the same file again has to count as a change.
            e.target.value = "";
          }}
        />
        {state === "sent" ? "Send another" : label}
      </label>
      <p>
        <span role="status">{said}</span>
        {busy && <span role="progressbar" aria-label={file} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>{Math.round(share * 100)}%</span>}
      </p>
    </div>
  );
}

const FRAG = `
uniform float at,dip,smear;uniform vec3 felt;
const float X=30.,Y=28.,B=50.,r=17.;
float leg,bend,half_;
// Where p is along the tube and across it, and which way is out.
vec4 along(vec2 p){
  float m=R.x*.5,side=p.x<m?1.:-1.;vec2 q=vec2(min(p.x,R.x-p.x),p.y);
  float s,d;vec2 n;
  if(q.y>Y+B){s=R.y-8.-q.y;d=X-q.x;n=vec2(-1.,0.);}
  else if(q.x<X+B){vec2 v=q-vec2(X+B,Y+B);s=leg+atan(-v.y,-v.x)*B;d=length(v)-B;n=normalize(v);}
  else{s=leg+bend+q.x-X-B;d=Y-q.y;n=vec2(0.,-1.);}
  return vec4(side>0.?s:2.*half_-s,d,n.x*side,n.y);
}
// Turned brass in a pale room: a bright window, a dark floor and a warm edge.
vec3 brass(float k){
  vec3 c=mix(vec3(.17,.10,.035),vec3(.80,.59,.29),smoothstep(-.95,.75,k));
  c=mix(c,vec3(.20,.12,.05),.65*exp(-pow((k+.12)/.16,2.)));
  return c+vec3(1.,.90,.66)*exp(-pow((k-.58)/.13,2.))*.62+vec3(.55,.36,.14)*exp(-pow((k+.82)/.10,2.))*.5;
}
void over(inout vec4 a,vec3 c,float k){a=vec4(mix(a.rgb,c,k),a.a+(1.-a.a)*k);}
void main(){
  // Most of the box is empty: the middle, where the button is, and the space outside the run.
  vec2 hole=vec2(X+B,Y+r+24.);
  if(P.y>hole.y+B*.5&&P.x>hole.x&&P.x<R.x-hole.x){o=vec4(0.);return;}
  float px=.75/S;leg=R.y-8.-Y-B;bend=1.5707963*B;half_=leg+bend+R.x*.5-X-B;
  vec4 w=along(P);float s=w.x,d=w.y,u=d/r,total=2.*half_;vec2 key=normalize(vec2(-.45,-.89));
  float face=dot(w.zw,key);
  vec4 c=vec4(0.);
  // Shadow on the wall behind.
  vec4 far=along(P-vec2(5.,11.));
  if(abs(d)>r+9.&&abs(far.y)>r+11.){o=vec4(0.);return;}
  float shade_=.22*smoothstep(11.,-9.,abs(far.y)-r)*smoothstep(-6.,8.,far.x)*smoothstep(-6.,8.,total-far.x);
   float ends=smoothstep(-px,px,s)*smoothstep(-px,px,total-s),tube=smoothstep(px,-px,abs(d)-r)*ends;
  // Glass lets most of the light through, so the wall seen through it is hardly in shadow.
  shade_*=(1.-.8*tube)*smoothstep(0.,16.,R.y-P.y);
  c=vec4(vec3(.10,.10,.12)*shade_,shade_);
  c.rgb+=vec3(.74,.83,.82)*tube*.30*(1.-c.a);c.a+=tube*.30*(1.-c.a);

  // The capsule: a clear barrel with the paper rolled up in it, felt at both ends.
  float body=62.+abs(smear),a0=mix(15.-dip*9.,total-77.,at)-max(smear,0.);
  float t=s-a0,e=min(t,body-t),rc=r*.80;
  vec2 bx=vec2(abs(t-body*.5)-body*.5+4.,abs(d)-rc+4.);
  float hull=min(max(bx.x,bx.y),0.)+length(max(bx,0.))-4.;
  float in_=smoothstep(px,-px,hull)*ends,k=clamp(d/rc,-1.,1.),lit=k*face;
  float fall=.40*smoothstep(7.,-4.,hull+3.-(d<0.?-2.:3.)*face)*tube;
  c.rgb*=1.-fall;c.a+=fall*(1.-c.a);
  float roll=d/(rc*.70),paper=smoothstep(px,-px,abs(d)-rc*.70)*smoothstep(13.,14.,e);
  vec3 sheet=vec3(.93,.90,.82)*(.66+.36*sqrt(max(1.-roll*roll,0.))+.16*roll*face);
  // Lines of writing, and the loose edge of the sheet along the roll.
  float row=smoothstep(.5,.2,abs(fract(t/3.6)-.5)*3.6-.35),word=step(.34,hash(vec2(floor(t/3.6),floor(d/2.6))));
  sheet*=1.-.30*row*word*step(abs(roll),.72);
  sheet*=1.-.40*smoothstep(1.1,.2,abs(d+rc*.30));
  vec3 barrel=mix(vec3(.50,.56,.55),vec3(.80,.85,.84),.5+.5*lit)*.86;
  vec3 cap=mix(barrel,sheet,paper);
  cap+=vec3(1.)*exp(-pow((lit-.52)/.10,2.))*.42;
  vec3 wool=felt*felt*(1.25+1.1*lit)+felt*felt*(noise(vec2(s,d)*1.7)-.5)*.7;
  wool*=.55+.45*sqrt(max(1.-k*k,0.));
  cap=mix(cap,sqrt(max(wool,0.)),smoothstep(10.+px,10.-px,e));
  cap=mix(cap,brass(lit),smoothstep(px,-px,abs(e-11.5)-1.7));
  over(c,cap*(c.a+(1.-c.a)),in_);

  // Front of the glass: dark where you look along the wall, a long window on the lit side, a thin one opposite.
  float wall=smoothstep(.80,1.,abs(u)),g=u*face;
  over(c,mix(vec3(.24,.31,.31),vec3(.62,.70,.69),.5+.5*g),tube*wall*.72);
  over(c,vec3(.36,.43,.43),tube*exp(-pow((abs(u)-.84)/.035,2.))*.35);
  float win=exp(-pow((u-.52*sign(face+.02))/.105,2.))*(.38+.52*abs(face));
  win*=.78+.22*smoothstep(.25,.6,noise(vec2(s*.03,3.)));
  over(c,vec3(1.),tube*win);
  over(c,vec3(1.),tube*exp(-pow((u+.70*sign(face+.02))/.04,2.))*.42);

  // Brass: a flared mouth at each end and two rings that hold the run.
  float z=min(s,total-s),mx=min(P.x,R.x-P.x),ring=X+B+(R.x*.5-X-B)*.38;
  float flare=r+2.6+2.2*smoothstep(5.,0.,z)+1.3*smoothstep(px,-px,abs(z-17.)-1.6);
  float mouth=smoothstep(px,-px,abs(d)-flare)*smoothstep(px,-px,z-19.)*ends;
  over(c,brass(d/flare*face+(abs(face)<.6?d/flare*.55*sign(w.z)*-1.:0.))*(1.-.45*smoothstep(1.,.2,abs(z-14.6)))*(1.-.4*smoothstep(1.,.2,abs(z-5.8))),mouth);
  float hoop=smoothstep(px,-px,abs(mx-ring)-4.)*smoothstep(px,-px,abs(d)-r-2.4)*step(P.y,Y+B);
  over(c,brass(d/(r+2.4))*(1.-.5*smoothstep(2.6,4.,abs(mx-ring))),hoop);
  o=vec4(min(c.rgb,vec3(c.a)),c.a);
}`;

const css = `
.fg-tube{position:relative;display:grid;align-content:center;justify-items:center;width:460px;max-width:100%;height:236px;padding:56px 66px 0;box-sizing:border-box}
.fg-tube canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fg-tube[data-flat] canvas{box-sizing:border-box;border:30px solid #c5d0cf;border-bottom:0;border-radius:70px 70px 0 0}
.fg-tube label{position:relative;display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:99px;background:#17181c;color:#fff;font-size:16px;font-weight:560;cursor:pointer;transition:scale .14s,opacity .2s;-webkit-tap-highlight-color:transparent}
.fg-tube label:active{scale:.97}
.fg-tube label[data-busy]{opacity:.45;cursor:default;scale:1}
.fg-tube label:has(:focus-visible){outline:2px solid #17181c;outline-offset:3px}
.fg-tube input{position:absolute;inset:0;width:100%;opacity:0;font-size:0;pointer-events:none}
.fg-tube p{display:flex;justify-content:center;gap:8px;box-sizing:border-box;width:100%;min-height:22px;margin:12px 0 0;font-size:15px;line-height:22px;font-variant-numeric:tabular-nums}
.fg-tube p [role=status]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
