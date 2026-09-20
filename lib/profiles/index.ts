/**
 * Publication profiles. Every value was read from the cited page (fetched Sept 2026).
 * A field with no value means the source did not state it — the UI shows "Not verified".
 * Do not add values without a sourceUrl. Policies change: re-check before submitting.
 */
export interface ProfileField { value?: string; sourceUrl?: string }
export interface PublicationProfile {
  name: string;
  program: string; // which contribution channel these rules describe
  fields: {
    typicalLength: ProfileField;
    audience: ProfileField;
    submissionMethod: ProfileField;
    originality: ProfileField;
    aiRequirements: ProfileField;
    promotional: ProfileField;
    sourcing: ProfileField;
  };
}

export const FIELD_LABELS: Record<keyof PublicationProfile["fields"], string> = {
  typicalLength: "Typical length",
  audience: "Audience",
  submissionMethod: "Submission method",
  originality: "Originality",
  aiRequirements: "AI-related requirements",
  promotional: "Promotional content",
  sourcing: "Sourcing expectations",
};

const HBR = "https://hbr.org/guidelines-for-authors";
const ENT = "https://www.entrepreneur.com/leadership-network/writer-guidelines";
const FORBES = "https://councils.forbes.com/blog/how-to-get-your-next-article-published-a-guide";
const FC = "https://board.fastcompany.com/blog/how-to-publish-an-article-with-fast-company-executive-board/";
const TC = "https://techcrunch.com/2019/11/20/submit-a-guest-post-to-extra-crunch/";

export const PROFILES: PublicationProfile[] = [
  {
    name: "Forbes",
    program: "Forbes Councils (member contributions). Not the same as Forbes staff/contributor writing.",
    fields: {
      typicalLength: { value: "500 to 1,000 words", sourceUrl: FORBES },
      audience: {},
      submissionMethod: { value: "Draft the article in the member dashboard and submit it there.", sourceUrl: FORBES },
      originality: { value: "New, original content; no text previously published, even on your own blog or LinkedIn.", sourceUrl: FORBES },
      aiRequirements: { value: "On submission you confirm the content is yours, is not AI-generated, and follows the guidelines. AI-generated content is listed as prohibited.", sourceUrl: FORBES },
      promotional: { value: "Takeaways should be valuable, unbiased and non-promotional.", sourceUrl: FORBES },
      sourcing: { value: "Guide emphasizes firsthand experience and expertise; no specific citation rule stated on this page.", sourceUrl: FORBES },
    },
  },
  {
    name: "Harvard Business Review",
    program: "HBR contributor guidelines for authors.",
    fields: {
      typicalLength: {},
      audience: { value: "Senior leaders who are driving change in their organizations.", sourceUrl: HBR },
      submissionMethod: { value: "Established authors email editors; new contributors use HBR's Submittable form.", sourceUrl: HBR },
      originality: { value: "Does not publish pieces that have appeared elsewhere; ideas should go beyond existing HBR coverage and not be easily replicable by asking a large language model.", sourceUrl: HBR },
      aiRequirements: { value: "Authors must openly tell their editor whether and how they used AI tools; humans remain responsible for the work.", sourceUrl: HBR },
      promotional: { value: "Does not publish pieces that come across as promotional of your products or services.", sourceUrl: HBR },
      sourcing: { value: "Rigorous citations, supporting research and relevant examples; disclose financial relationships with cited companies.", sourceUrl: HBR },
    },
  },
  {
    name: "Entrepreneur",
    program: "Entrepreneur Leadership Network writer guidelines (membership program).",
    fields: {
      typicalLength: { value: "About 800–1,000 words; rarely runs pieces shorter than 800.", sourceUrl: ENT },
      audience: { value: "Business leaders and entrepreneurs; content should appeal to most readers rather than a niche.", sourceUrl: ENT },
      submissionMethod: { value: "Submit bio, headshot and article through Entrepreneur's CMS after account activation.", sourceUrl: ENT },
      originality: { value: "Only 100% new writing; previously published articles are not accepted, even if edited.", sourceUrl: ENT },
      aiRequirements: { value: "Articles with AI-generated text are not accepted; submissions are run through an AI detector.", sourceUrl: ENT },
      promotional: { value: "Not a place to promote people, companies or services; paid links and undisclosed financial relationships are prohibited.", sourceUrl: ENT },
      sourcing: { value: "Embed links to original sources (studies, stats); acknowledge any quoted or borrowed information.", sourceUrl: ENT },
    },
  },
  {
    name: "Fast Company",
    program: "Fast Company Executive Board (member contributions). Not the same as Fast Company editorial submissions.",
    fields: {
      typicalLength: { value: "500 to 1,000 words", sourceUrl: FC },
      audience: {},
      submissionMethod: { value: "Submit through the member dashboard via “Submit for Editor Review”.", sourceUrl: FC },
      originality: { value: "No text previously published, even on your own blog or LinkedIn.", sourceUrl: FC },
      aiRequirements: {},
      promotional: {},
      sourcing: {},
    },
  },
  {
    name: "TechCrunch",
    program: "TechCrunch guest columns (2019 announcement; may be outdated).",
    fields: {
      typicalLength: { value: "1,000 to 2,000 words is average.", sourceUrl: TC },
      audience: { value: "Informed and highly engaged readers.", sourceUrl: TC },
      submissionMethod: { value: "Email a complete draft, or a detailed summary, to the guest columns address.", sourceUrl: TC },
      originality: {},
      aiRequirements: {},
      promotional: { value: "OK to mention your work, but not too self-promotional; talk about your experience, not your company.", sourceUrl: TC },
      sourcing: { value: "Link back to external sources so editors can fact-check.", sourceUrl: TC },
    },
  },
];

export const getProfile = (name: string) => PROFILES.find((p) => p.name === name);
