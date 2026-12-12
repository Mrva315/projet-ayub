import HeroCar from "./HeroCar";
import Logo from "./Logo";
import VioletLines from "./VioletLines";

/*
 * Animation d'entrée : la voiture traverse l'écran, le logo apparaît, puis tout s'efface (2,6 s).
 * Montrée une seule fois par visite : le petit script ci-dessous marque la visite dans le navigateur,
 * et la classe « intro-vue » masque l'animation aux pages suivantes, sans clignotement.
 * Un clic ou une touche permet de la passer.
 */
const SCRIPT = `try{var d=document.documentElement;if(sessionStorage.getItem("mtl-intro")){d.classList.add("intro-vue")}else{sessionStorage.setItem("mtl-intro","1");var s=function(){d.classList.add("intro-vue")};addEventListener("keydown",s,{once:true});addEventListener("pointerdown",s,{once:true});setTimeout(s,2700)}}catch(e){}`;

export default function IntroAnimation() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className="intro bg-nuit fixed inset-0 z-[100] grid place-items-center overflow-hidden" aria-hidden>
        <VioletLines />
        <div className="relative flex w-full flex-col items-center">
          <div className="intro-logo scale-150">
            <Logo size={44} light id="mtl-g-intro" />
          </div>
          <div className="intro-car mt-8 w-[min(80vw,520px)]">
            <HeroCar id="hc-intro" className="w-full drop-shadow-[0_10px_40px_rgba(139,61,255,0.6)]" />
          </div>
        </div>
      </div>
    </>
  );
}
