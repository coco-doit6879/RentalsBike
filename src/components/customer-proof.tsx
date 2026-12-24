"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "./language";
import { Arrow } from "./primitives";

export function CustomerProof() {
  const { t } = useLanguage();
  return (
    <section className="customer-proof" aria-labelledby="customer-proof-title">
      <div className="container customer-proof-grid">
        <div className="customer-proof-portrait">
          <Image
            src="/media/customers/renter-white-portrait.webp"
            alt={t(
              "Khách thuê đội mũ bảo hiểm, mỉm cười trên chiếc VinFast màu trắng",
              "A renter in a helmet smiling on a white VinFast scooter",
            )}
            width={738}
            height={1313}
            sizes="(max-width: 900px) 100vw, 40vw"
          />
        </div>
        <div className="customer-proof-copy">
          <h2 className="section-title" id="customer-proof-title">
            {t(
              "Khách đã lên xe.\nGiờ đến lượt bạn.",
              "Our renter is on board.\nYour turn next.",
            )}
          </h2>
          <p>
            {t(
              "Ảnh thật của khách thuê xe tại MS TAM, trên chiếc VinFast màu trắng.",
              "Real photos of an MS TAM customer on a white VinFast rental scooter.",
            )}
          </p>
          <Link className="btn btn-light" href="/rent">
            {t("Đăng ký thuê xe", "Request a rental")}
            <Arrow />
          </Link>
        </div>
        <div className="customer-proof-street">
          <Image
            src="/media/customers/renter-white-street.webp"
            alt={t(
              "Khách thuê ngồi trên chiếc VinFast màu trắng bên đường phố rợp cây",
              "The renter seated on the white VinFast scooter beside a tree-lined street",
            )}
            width={1920}
            height={1080}
            sizes="(max-width: 900px) 100vw, 60vw"
          />
        </div>
      </div>
    </section>
  );
}
