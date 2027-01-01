import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { Resend } from "resend";

export const runtime = "nodejs";

type ReviewPayload = {
  fullName?: unknown;
  businessName?: unknown;
  website?: unknown;
  email?: unknown;
  phone?: unknown;
  trade?: unknown;
  goal?: unknown;
  consent?: unknown;
  companyFax?: unknown;
};

// Best-effort limits. Each server instance keeps its own counts, so pair this
// with a Vercel Firewall rate-limit rule for a hard cap.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_CONFIRMATIONS_PER_EMAIL = 1;
const recentHits = new Map<string, number[]>();

function overLimit(key: string, max: number) {
  const now = Date.now();

  if (recentHits.size > 1000) {
    for (const [storedKey, times] of recentHits) {
      if (times.every((time) => now - time >= WINDOW_MS)) {
        recentHits.delete(storedKey);
      }
    }
  }

  const recent = (recentHits.get(key) ?? []).filter(
    (time) => now - time < WINDOW_MS
  );
  if (recent.length >= max) return true;

  recentHits.set(key, [...recent, now]);
  return false;
}

// The confirmation goes to an unverified address, so never echo a link or a
// long message back through the name field.
function greetingName(fullName: string) {
  const first = fullName.split(/\s+/)[0];
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? first : "";
}

type Mail = {
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
};

async function sendFromMailbox(mail: Mail) {
  const user = process.env.GMAIL_USER || "hello@andigitalstudio.com";
  // Google shows app passwords in groups of four, so drop any pasted spaces.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!pass) return false;

  try {
    await nodemailer
      .createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user, pass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      })
      .sendMail({ ...mail, from: { name: "Nasif Ali", address: user } });
    return true;
  } catch (error) {
    console.warn(
      "Gmail confirmation email error:",
      error instanceof Error ? error.message : "unknown"
    );
    return false;
  }
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normaliseWebsite(value: string) {
  const candidate = /^https?:\/\//i.test(value)
    ? value
    : `https://${value}`;

  try {
    const url = new URL(candidate);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ReviewPayload;

    const fullName = text(body.fullName, 100);
    const businessName = text(body.businessName, 120);
    const websiteInput = text(body.website, 240);
    const email = text(body.email, 160).toLowerCase();
    const phone = text(body.phone, 60);
    const trade = text(body.trade, 100);
    const goal = text(body.goal, 1500);
    const companyFax = text(body.companyFax, 160);
    const consent = body.consent === true;

    // Honeypot: quietly accept obvious bot submissions without sending email.
    if (companyFax) {
      return NextResponse.json({ ok: true });
    }

    // Optional: some trades businesses do not have a website yet.
    const website = websiteInput ? normaliseWebsite(websiteInput) : "";

    if (website === null) {
      return NextResponse.json(
        {
          error:
            "Please check the website address, or leave it blank if you don't have one.",
        },
        { status: 400 }
      );
    }

    if (
      !fullName ||
      !businessName ||
      !validEmail(email) ||
      !trade ||
      !goal ||
      !consent
    ) {
      return NextResponse.json(
        {
          error:
            "Please complete the required fields and check the confirmation box.",
        },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

    if (overLimit(`ip:${ip}`, MAX_PER_IP)) {
      return NextResponse.json(
        {
          error:
            "You've sent a few requests already. Please wait ten minutes, or email hello@andigitalstudio.com.",
        },
        { status: 429 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const toEmail =
      process.env.REVIEW_TO_EMAIL || "hello@andigitalstudio.com";
    const fromEmail =
      process.env.REVIEW_FROM_EMAIL ||
      "AN Digital Studio <reviews@mail.andigitalstudio.com>";

    if (!apiKey) {
      console.error("RESEND_API_KEY is not configured.");
      return NextResponse.json(
        {
          error:
            "The review form is temporarily unavailable. Please email hello@andigitalstudio.com.",
        },
        { status: 500 }
      );
    }

    const resend = new Resend(apiKey);

    const safe = {
      fullName: escapeHtml(fullName),
      businessName: escapeHtml(businessName),
      website: escapeHtml(website || "No website yet"),
      email: escapeHtml(email),
      phone: escapeHtml(phone || "Not supplied"),
      trade: escapeHtml(trade),
      goal: escapeHtml(goal).replaceAll("\n", "<br />"),
    };

    const internal = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo: email,
      subject: `Website review request — ${businessName}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#101b32;line-height:1.6">
          <h1 style="font-size:24px;margin:0 0 20px">New website review request</h1>
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="padding:8px 0;font-weight:700">Name</td><td>${safe.fullName}</td></tr>
            <tr><td style="padding:8px 0;font-weight:700">Business</td><td>${safe.businessName}</td></tr>
            <tr><td style="padding:8px 0;font-weight:700">Website</td><td>${safe.website}</td></tr>
            <tr><td style="padding:8px 0;font-weight:700">Trade</td><td>${safe.trade}</td></tr>
            <tr><td style="padding:8px 0;font-weight:700">Email</td><td>${safe.email}</td></tr>
            <tr><td style="padding:8px 0;font-weight:700">Phone</td><td>${safe.phone}</td></tr>
          </table>
          <h2 style="font-size:18px;margin:24px 0 8px">What they want to improve</h2>
          <p style="margin:0">${safe.goal}</p>
          <hr style="border:0;border-top:1px solid #e2e8f0;margin:28px 0" />
          <p style="font-size:12px;color:#64748b;margin:0">
            Submitted through the AN Digital Studio website review form.
          </p>
        </div>
      `,
    });

    if (internal.error) {
      console.error("Resend internal email error:", internal.error);
      return NextResponse.json(
        {
          error:
            "We could not send your request. Please email hello@andigitalstudio.com.",
        },
        { status: 500 }
      );
    }

    // The enquiry is already delivered, so a repeat only skips the confirmation.
    if (overLimit(`email:${email}`, MAX_CONFIRMATIONS_PER_EMAIL)) {
      return NextResponse.json({ ok: true });
    }

    const firstName = greetingName(fullName);

    // Acknowledgement email. Its failure should not lose the main enquiry.
    // Plain and personal, like a normal one-to-one email: simple layouts with no
    // sales wording are less likely to be filtered as spam.
    const fromAddress = fromEmail.match(/<([^>]+)>/)?.[1] ?? fromEmail;
    const greeting = firstName ? `Hi ${firstName},` : "Hi,";
    const nextStep = website
      ? "We'll look through your website and email you the first things we'd improve within two working days."
      : "You don't have a website yet, so we'll email you what we'd put on your first one within two working days.";
    const lines = [
      greeting,
      `Thanks, we've got your request. ${nextStep}`,
      "If you'd like to add anything, just reply to this email.",
    ];

    const confirmation = (signOff: string[]) => ({
      to: email,
      replyTo: toEmail,
      subject: "We've got your website review request",
      text: [...lines, signOff.join("\n")].join("\n\n"),
      html: [...lines, signOff.join("<br />")]
        .map((block) => `<p>${block}</p>`)
        .join(""),
    });

    // Sent from the real hello@ mailbox, because Gmail filtered the Resend one
    // as spam. Google Workspace adds the studio name and link under every email
    // from that mailbox, so only the backup through Resend spells them out.
    const sentFromMailbox = await sendFromMailbox(confirmation(["Nasif Ali"]));

    if (!sentFromMailbox) {
      const backup = await resend.emails.send({
        ...confirmation([
          "Nasif Ali",
          "AN Digital Studio",
          "andigitalstudio.com",
        ]),
        from: `Nasif Ali <${fromAddress}>`,
      });

      if (backup.error) {
        console.warn("Resend confirmation email error:", backup.error);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Website review form error:", error);

    return NextResponse.json(
      {
        error:
          "Something went wrong. Please email hello@andigitalstudio.com.",
      },
      { status: 500 }
    );
  }
}
