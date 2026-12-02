import { createContext, ReactNode, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "reservatech_theme";

function getSystemTheme(): Theme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    // localStorage pode estar indisponível (modo privado, por exemplo).
    // O tema continua funcionando normalmente, só não é lembrado depois.
    return null;
  }
}

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * Controla o tema (claro/escuro) de toda a aplicação.
 *
 * Regra adotada: se o usuário nunca escolheu um tema manualmente, a
 * aplicação segue a preferência do sistema operacional dele (inclusive
 * em tempo real, se ele mudar o tema do Windows/Mac enquanto o site
 * está aberto). Assim que ele clica no botão de alternar tema, essa
 * escolha manual passa a valer e é lembrada no localStorage.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => getStoredTheme() ?? getSystemTheme());

  // Aplica o tema atual no <html> (via atributo data-theme, lido pelo
  // styles.css) e lembra a escolha para a próxima visita.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Sem problema se não conseguir salvar - o tema só não persiste.
    }
  }, [theme]);

  // Acompanha mudanças no tema do sistema operacional, mas só enquanto
  // o usuário não tiver feito uma escolha manual nesta aplicação.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function handleSystemChange(event: MediaQueryListEvent) {
      if (getStoredTheme()) return;
      setTheme(event.matches ? "dark" : "light");
    }
    media.addEventListener("change", handleSystemChange);
    return () => media.removeEventListener("change", handleSystemChange);
  }, []);

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme precisa ser usado dentro de um <ThemeProvider>.");
  }
  return context;
}
