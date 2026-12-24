"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { customerPhotos } from "@/data/customer-photos";
import { useLanguage } from "./language";
import { Arrow } from "./primitives";

export function CustomerProof() {
  const { t } = useLanguage();
  const [featured, ...photos] = customerPhotos;
  const strip = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  function updateEdge() {
    const el = strip.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdge((now) =>
      now.start === start && now.end === end ? now : { start, end },
    );
  }
  function move(direction: 1 | -1) {
    const el = strip.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.7 });
  }
  useEffect(() => {
    updateEdge();
    window.addEventListener("resize", updateEdge);
    return () => window.removeEventListener("resize", updateEdge);
  }, []);
  return (
    <section className="customer-proof" aria-labelledby="customer-proof-title">
      <div className="container customer-proof-grid">
        <div className="customer-proof-portrait">
          <Image
            src={featured.src}
            alt={t(featured.vi, featured.en)}
            width={featured.width}
            height={featured.height}
            sizes="(max-width: 900px) 100vw, 40vw"
          />
        </div>
        <div className="customer-proof-copy">
          <h2 className="section-title" id="customer-proof-title">
            {t(
              "Khách đã lên xe.\nGiờ đến lượt bạn.",
              "Our renters are on board.\nYour turn next.",
            )}
          </h2>
          <p>
            {t(
              "Ảnh thật của khách thuê xe tại MS TAM.",
              "Real photos of MS TAM rental customers.",
            )}
          </p>
          <Link className="btn btn-light" href="/rent">
            {t("Đăng ký thuê xe", "Request a rental")}
            <Arrow />
          </Link>
        </div>
        <div className="customer-proof-strip">
          {!(edge.start && edge.end) && (
            <div className="customer-proof-arrows">
              <button
                type="button"
                aria-label={t("Ảnh trước", "Previous photos")}
                disabled={edge.start}
                onClick={() => move(-1)}
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={t("Ảnh tiếp theo", "Next photos")}
                disabled={edge.end}
                onClick={() => move(1)}
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </div>
          )}
          <ul
            ref={strip}
            tabIndex={0}
            aria-label={t("Ảnh khách thuê xe", "Customer photos")}
            onScroll={updateEdge}
          >
            {photos.map((photo) => (
              <li key={photo.src}>
                <Image
                  src={photo.src}
                  alt={t(photo.vi, photo.en)}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 900px) 85vw, 50vw"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
