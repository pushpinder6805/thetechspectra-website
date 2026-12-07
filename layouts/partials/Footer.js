import Logo from "@components/Logo";
import Social from "@components/Social";
import businessConfig from "@config/business.json";
import config from "@config/config.json";
import menu from "@config/menu.json";
import social from "@config/social.json";
import { markdownify } from "@lib/utils/textConverter";
import Link from "next/link";
export default function Footer() {
  const hasSocial = Object.values(social).some(
    (v) => typeof v === "string" && v.trim().length > 0,
  );
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>{config.params.footer_content}</p>
            {hasSocial && <Social source={social} className="social-icons" />}
          </div>
          {menu.footer.map((col) => (
            <div key={col.name}>
              <h2>{col.name}</h2>
              <ul>
                {col.menu.map((item) => (
                  <li key={item.text}>
                    <Link href={item.url}>{item.text}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          {markdownify(config.params.copyright, "p")}
          <span>
            {businessConfig.legalEntityName} • {businessConfig.billingAddress}
          </span>
        </div>
      </div>
    </footer>
  );
}
