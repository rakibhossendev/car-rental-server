import Stripe from "stripe";
import { env } from "./environment.js";

export const stripe = new Stripe(env.STRIPE_SECRET_KEY || "sk_test_placeholder");
