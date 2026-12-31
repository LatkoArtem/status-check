import { Body, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";

// The light theme of the app. A mail client has no CSS variables, so the values
// of globals.css are written out here, once for all emails.
export const COLORS = {
  text: "#172b4d",
  muted: "#44546f",
  border: "#dcdfe4",
  surface: "#f7f8f9",
  blue: "#0c66e4",
};

/** What every email has: the name of the app, a greeting and the last line. */
export function Frame({
  preview,
  recipientName,
  children,
}: {
  preview: string;
  recipientName: string;
  children: React.ReactNode;
}) {
  return (
    <Html lang="uk">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: COLORS.surface,
          color: COLORS.text,
          fontFamily: "'Noto Sans', 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <Container
          style={{
            margin: "32px auto",
            padding: "24px 32px",
            maxWidth: "560px",
            backgroundColor: "#ffffff",
            border: `1px solid ${COLORS.border}`,
            borderRadius: "8px",
          }}
        >
          <Heading style={{ margin: "0 0 20px", color: COLORS.blue, fontSize: "16px", fontWeight: "600" }}>
            Status Check
          </Heading>
          <Paragraph>Привіт, {recipientName}!</Paragraph>
          {children}
          <Hr style={{ margin: "24px 0 12px", borderColor: COLORS.border }} />
          <Text style={{ margin: "0", color: COLORS.muted, fontSize: "13px" }}>
            Status Check: зобов’язання команди й дедлайни
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const Paragraph = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ margin: "0 0 12px", fontSize: "15px", lineHeight: "1.5" }}>{children}</Text>
);

/** The commitment itself: a card with a coloured edge, like in the calendar. */
export function Card({ title, edge = COLORS.blue, children }: { title: string; edge?: string; children: React.ReactNode }) {
  return (
    <Section
      style={{
        margin: "16px 0",
        padding: "12px 16px",
        border: `1px solid ${COLORS.border}`,
        borderLeft: `3px solid ${edge}`,
        borderRadius: "3px",
      }}
    >
      <Text style={{ margin: "0 0 4px", fontSize: "15px", fontWeight: "600" }}>{title}</Text>
      {children}
    </Section>
  );
}

export const Line = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ margin: "0", color: COLORS.muted, fontSize: "14px", lineHeight: "1.5" }}>{children}</Text>
);
