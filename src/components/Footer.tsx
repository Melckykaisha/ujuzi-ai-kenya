import courseraLogo from "@/assets/coursera-logo.png";
import freecodecampLogo from "@/assets/freecodecamp-logo.svg";

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border mt-auto">
      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            © 2025 Ujuzi-AI | Career guidance for Kenyan graduates
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Trusted partners:</span>
            <div className="flex items-center gap-4">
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
                src="https://ajiradigital.go.ke/images/ajira-logo.svg" 
                alt="Ajira Digital" 
                className="h-5"
              />
              <img 
                src="https://www.must.ac.ke/wp-content/uploads/2023/01/cropped-logo-1.png" 
                alt="Meru University of Science and Technology" 
                className="h-6"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
