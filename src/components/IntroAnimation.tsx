import Image from "next/image";
import Logo from "./Logo";
import LightLines from "./LightLines";

/*
 * Animation d'entrée : la photo de la voiture défile avec un flou de vitesse, le logo apparaît, puis tout s'efface (2,6 s).
 * Montrée une seule fois par visite : le petit script ci-dessous marque la visite dans le navigateur,
 * et la classe « intro-vue » masque l'animation aux pages suivantes, sans clignotement.
 * Un clic ou une touche permet de la passer.
 */
const SCRIPT = `try{var d=document.documentElement;if(sessionStorage.getItem("mtl-intro")){d.classList.add("intro-vue")}else{sessionStorage.setItem("mtl-intro","1");var s=function(){d.classList.add("intro-vue")};addEventListener("keydown",s,{once:true});addEventListener("pointerdown",s,{once:true});setTimeout(s,2700)}}catch(e){}`;

export default function IntroAnimation() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className="intro fixed inset-0 z-[100] overflow-hidden bg-black" aria-hidden>
        {/* La voiture arrive floue (vitesse), se fige un instant, puis repart */}
        <div className="intro-car absolute inset-0">
          <Image src="/images/rs3-hero.jpg" alt="" fill sizes="100vw" className="object-cover object-[55%_88%]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black" />
        <LightLines />
        <div className="relative grid h-full place-items-center">
          <div className="intro-logo scale-[1.7]">
            <Logo size={56} light id="mtl-g-intro" />
          </div>
        </div>
      </div>
    </>
  );
}
