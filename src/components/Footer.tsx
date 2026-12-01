import courseraLogo from "@/assets/coursera-logo.png";
import freecodecampLogo from "@/assets/freecodecamp-logo.svg";
import ajiraLogo from "@/assets/ajira-logo.png";
import mustLogo from "@/assets/must-logo.png";

const Footer = () => {
  return (
    <>
      <footer className="fixed inset-x-0 bottom-0 z-40 bg-card border-t border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              © 2025 Ujuzi-AI | Career guidance for Kenyan graduates
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
              <span className="text-xs sm:text-sm text-muted-foreground">Trusted partners:</span>
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap justify-center">
                <img
                  src="https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_92x30dp.png"
                  alt="Google"
                  className="h-5"
                />
                <img
                  src={courseraLogo}
                  alt="Coursera"
                  className="h-5"
                />
                <img
                  src={freecodecampLogo}
                  alt="freeCodeCamp"
                  className="h-5 bg-black rounded px-1"
                />
                <img
                  src={ajiraLogo}
                  alt="Ajira Digital"
                  className="h-5"
                />
                <img
                  src={mustLogo}
                  alt="Meru University of Science and Technology"
                  className="h-6"
                />
              </div>
            </div>
          </div>
        </div>
      </footer>
      <div aria-hidden="true" className="h-48 shrink-0 sm:h-28 md:h-16" />
    </>
  );
};

export default Footer;
