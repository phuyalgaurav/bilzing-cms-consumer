"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductCardProps extends Omit<React.ComponentPropsWithoutRef<typeof motion.div>, "children"> {
  imageUrl?: string;
  name: string;
  tagline?: string;
  price?: number;
  currency?: string;
  isCouponPrice?: boolean;
  originalPrice?: number;
  offerText?: string;
  action?: React.ReactNode;
}

function formatPrice(amount: number, currency: string) {
  try { return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount); }
  catch { return `${currency} ${amount.toLocaleString()}`; }
}

const ProductCard = React.forwardRef<HTMLDivElement, ProductCardProps>(function ProductCard({
  className,
  imageUrl,
  name,
  tagline,
  price,
  currency = "USD",
  isCouponPrice = false,
  originalPrice,
  offerText,
  action,
  ...props
}, ref) {
  const reduceMotion = useReducedMotion();
  return <motion.div
    ref={ref}
    className={cn("product-card-2", className)}
    whileHover={reduceMotion ? undefined : { y: -5 }}
    transition={{ type: "spring", stiffness: 300, damping: 24 }}
    {...props}
  >
    <div className="product-card-2-media">
      {imageUrl ? <img src={imageUrl} alt={name} loading="lazy" /> : <span aria-hidden="true">{name.slice(0, 1)}</span>}
    </div>
    <div className="product-card-2-copy">
      <h3>{name}</h3>
      {tagline ? <p>{tagline}</p> : null}
    </div>
    <div className="product-card-2-meta">
      {price !== undefined ? <div className="product-card-2-price"><strong>{formatPrice(price, currency)}</strong>{isCouponPrice ? <span>Coupon price</span> : null}</div> : null}
      {originalPrice !== undefined || offerText ? <div className="product-card-2-offer">{originalPrice !== undefined ? <span>{formatPrice(originalPrice, currency)}</span> : null}{offerText ? <b>{offerText}</b> : null}</div> : null}
      {action ? <div className="product-card-2-action">{action}<ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.5} /></div> : null}
    </div>
  </motion.div>;
});

ProductCard.displayName = "ProductCard";
export { ProductCard };
