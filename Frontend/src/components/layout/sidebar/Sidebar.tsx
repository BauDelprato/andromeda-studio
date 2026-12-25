import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LuLayoutDashboard,
  LuUsers,
  LuCreditCard,
  LuWallet,
  LuTag,
  LuChartPie,
  LuChevronLeft,
  LuChevronRight,
  LuLogOut,
  /*LuNotebookPen,*/
  LuUser,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { useAuth } from "@/features/auth/context/AuthContext";
import { isAdminRole } from "@/features/auth/lib/roles";
import styles from "./Sidebar.module.css";

interface NavItem {
  label: string;
  path: string;
  icon: IconType;
  badge?: string | number;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Inicio", path: "/", icon: LuLayoutDashboard },
  { label: "Alumnos", path: "/students", icon: LuUser },
  { label: "Grupos", path: "/crews", icon: LuUsers },
  /*{ label: "Inscripciones", path: "/registrations", icon: LuNotebookPen },*/
  { label: "Pagos", path: "/payments", icon: LuCreditCard },
  { label: "Caja", path: "/cash-register", icon: LuWallet },
  { label: "Descuentos", path: "/discounts", icon: LuTag },
  { label: "Dashboard", path: "/dashboard", icon: LuChartPie, adminOnly: true },
];

function Sidebar() {
  const { session } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const canViewAdmin = isAdminRole(session?.role);

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || canViewAdmin);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };

  return (
    <aside
      className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""}`}
      aria-label="Navegación principal"
    >
      {/* Botón de toggle colapsar/expandir */}
      <div className={styles.toggleWrapper}>
        <button
          type="button"
          onClick={toggleCollapse}
          className={styles.toggleBtn}
          aria-label={isCollapsed ? "Expandir menú" : "Colapsar menú"}
          title={isCollapsed ? "Expandir menú" : "Colapsar menú"}
        >
          {isCollapsed ? <LuChevronRight size={18} /> : <LuChevronLeft size={18} />}
        </button>
      </div>

      {/* Navegación central */}
      <nav className={styles.nav}>
        <ul className={styles.navList}>
          {visibleNavItems.map(({ label, path, icon: Icon, badge }) => (
            <li key={path} className={styles.navItem}>
              <NavLink
                to={path}
                end={path === "/"}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.active : ""}`
                }
                title={isCollapsed ? label : undefined}
              >
                <span className={styles.iconWrapper}>
                  <Icon size={20} />
                </span>
                {!isCollapsed && <span className={styles.linkLabel}>{label}</span>}
                {!isCollapsed && badge && (
                  <span className={styles.badge}>{badge}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer / Opciones secundarias */}
      <div className={styles.footer}>
        <ul className={styles.navList}>
          <li className={styles.navItem}>
            <button
              type="button"
              className={`${styles.navLink} ${styles.logoutBtn}`}
              onClick={() => console.log("Cerrar sesión")}
              title={isCollapsed ? "Cerrar sesión" : undefined}
            >
              <span className={styles.iconWrapper}>
                <LuLogOut size={20} />
              </span>
              {!isCollapsed && <span className={styles.linkLabel}>Cerrar sesión</span>}
            </button>
          </li>
        </ul>
      </div>
    </aside>
  );
}

export default Sidebar;