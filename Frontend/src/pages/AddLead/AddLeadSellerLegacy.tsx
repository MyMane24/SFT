import React, { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Globe, Phone, MessageCircle, Share2, Search,
  Target, Clock, Calendar, MapPin, User, Building2,
  Briefcase, Users, Zap, Thermometer, Snowflake,
  DollarSign, Home, Landmark, Factory,
  Key, Shield, FileText,
} from "lucide-react";
import { WizardLayout } from "../../components/wizard/WizardLayout";
import { SectionCard } from "../../components/form/SectionCard";
import { ChipSelector } from "../../components/form/ChipSelector";
import { AutocompleteInput } from "../../components/form/AutocompleteInput";
import { MobileNumberInput } from "../../components/form/MobileNumberInput";
import { SelectableCardGroup, SelectableOption } from "../../components/form/SelectableCardGroup";
import { DraftSavedIndicator, useDraftIndicator } from "../../components/form/DraftIndicator";
import { Input } from "../../components/ui/Input";
import { useLeadWizard } from "../../contexts/LeadWizardContext";
import { SellingSection } from "../../components/form/SellingSection";
import { RentalSection } from "../../components/form/RentalSection";
import { PropertyConfigurationRenderer } from "../../components/propertyConfiguration/PropertyConfigurationRenderer";
import { getSectionsForType, getValidationErrors } from "../../config/configurationRegistry";
import { PropertyPricingRenderer } from "../../components/propertyPricing/PropertyPricingRenderer";
import { getPricingSectionsForType, getPricingValidationErrors } from "../../config/pricingRegistry";
import { ReviewRenderer } from "../../components/reviewEngine/ReviewRenderer";
import { getReviewSections, getReviewValidationStatus } from "../../config/reviewRegistry";

const SELLER_STEPS = [
  { label: "Customer Information" },
  { label: "Property Requirement" },
  { label: "Property Configuration" },
  { label: "Pricing & Qualification" },
  { label: "Review & Submit" },
];

const CUSTOMER_TYPES: SelectableOption[] = [
  { value: "individual", label: "Individual", description: "Private property owner", icon: <User size={24} /> },
  { value: "builder", label: "Builder", description: "Real estate developer", icon: <Building2 size={24} /> },
  { value: "channel_partner", label: "Channel Partner", description: "Broker / Agent", icon: <Briefcase size={24} /> },
  { value: "company", label: "Company", description: "Corporate entity", icon: <Users size={24} /> },
];

const LEAD_SOURCES: SelectableOption[] = [
  { value: "website", label: "Website", icon: <Globe size={20} /> },
  { value: "call", label: "Call", icon: <Phone size={20} /> },
  { value: "whatsapp", label: "WhatsApp", icon: <MessageCircle size={20} /> },
  { value: "meta", label: "Meta", icon: <Share2 size={20} /> },
  { value: "google", label: "Google", icon: <Search size={20} /> },
  { value: "referral", label: "Referral", icon: <Users size={20} /> },
  { value: "walkin", label: "Walk-in", icon: <MapPin size={20} /> },
  { value: "manual", label: "Manual", icon: <Target size={20} /> },
];

const PRIORITY_OPTIONS: SelectableOption[] = [
  { value: "hot", label: "Hot", icon: <Zap size={18} />, color: "text-red-600" },
  { value: "warm", label: "Warm", icon: <Thermometer size={18} />, color: "text-orange-600" },
  { value: "cold", label: "Cold", icon: <Snowflake size={18} />, color: "text-blue-600" },
];

const TIMELINE_OPTIONS: SelectableOption[] = [
  { value: "immediate", label: "Immediate", icon: <Zap size={18} /> },
  { value: "1week", label: "Within 1 Week", icon: <Clock size={18} /> },
  { value: "1month", label: "Within 1 Month", icon: <Calendar size={18} /> },
  { value: "exploring", label: "Just Exploring", icon: <Search size={18} /> },
];

const PREFERRED_CONTACT = [
  { value: "call", label: "Call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

const CITIES = [
  "Mumbai", "Delhi", "Bangalore", "Pune", "Hyderabad",
  "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow",
  "Surat", "Chandigarh", "Indore", "Bhopal", "Nagpur",
];

const LOCALITY_MAP: Record<string, string[]> = {
  Mumbai: ["Andheri West", "Bandra West", "Juhu", "Powai", "Worli", "Malad West", "Thane West", "Navi Mumbai"],
  Delhi: ["Dwarka", "Rohini", "Saket", "Lajpat Nagar", "Karol Bagh", "Hauz Khas", "Vasant Kunj", "Pitampura"],
  Bangalore: ["Whitefield", "Electronic City", "Indiranagar", "Koramangala", "JP Nagar", "HSR Layout", "Marathahalli", "Yelahanka"],
  Pune: ["Hinjewadi", "Kharadi", "Baner", "Wakad", "Koregaon Park", "Viman Nagar", "Hadapsar", "Bibvewadi"],
  Hyderabad: ["Gachibowli", "Hitech City", "Madhapur", "Kondapur", "Banjara Hills", "Jubilee Hills", "Kukatpally", "Miyapur"],
  Chennai: ["OMR", "Velachery", "Thoraipakkam", "Porur", "Adyar", "T Nagar", "Anna Nagar", "Chromepet"],
  Kolkata: ["Salt Lake", "New Town", "Rajarhat", "Dum Dum", "Ballygunge", "Alipore", "Kasba", "Behala"],
  Ahmedabad: ["SG Highway", "Prahlad Nagar", "Bopal", "Satellite", "Vastrapur", "Bodakdev", "Thaltej", "Chandkheda"],
  Jaipur: ["Malviya Nagar", "Vaishali Nagar", "Mansarovar", "Tonk Road", "Ajmer Road", "Sitapura", "Jagatpura", "Gopalpura"],
  Lucknow: ["Gomti Nagar", "Hazratganj", "Indira Nagar", "Aliganj", "Mahanagar", "Rajajipuram", "Vibhuti Khand", "Jankipuram"],
};

const TRANSACTION_TYPES: SelectableOption[] = [
  { value: "sell", label: "Sell", description: "Full ownership transfer", icon: <DollarSign size={24} /> },
  { value: "sell_rent", label: "Sell + Rent Out", description: "Open to both selling and renting", icon: <Home size={24} /> },
  { value: "rent", label: "Rent Out", description: "Lease to a tenant", icon: <Key size={24} /> },
  { value: "lease", label: "Lease", description: "Long-term lease agreement", icon: <FileText size={24} /> },
];

const PROPERTY_CATEGORIES: SelectableOption[] = [
  { value: "residential", label: "Residential", description: "Homes and apartments", icon: <Home size={24} /> },
  { value: "commercial", label: "Commercial", description: "Business properties", icon: <Building2 size={24} /> },
  { value: "land", label: "Land / Plot", description: "Vacant land or plots", icon: <Landmark size={24} /> },
  { value: "industrial", label: "Industrial", description: "Factories and sheds", icon: <Factory size={24} /> },
];

const RESIDENTIAL_TYPES: SelectableOption[] = [
  { value: "apartment", label: "Apartment", icon: <Building2 size={20} /> },
  { value: "villa", label: "Villa", icon: <Home size={20} /> },
  { value: "independent_house", label: "Independent House", icon: <Home size={20} /> },
  { value: "row_house", label: "Row House", icon: <Home size={20} /> },
  { value: "studio", label: "Studio", icon: <Home size={20} /> },
  { value: "penthouse", label: "Penthouse", icon: <Building2 size={20} /> },
];

const COMMERCIAL_TYPES: SelectableOption[] = [
  { value: "office", label: "Office", icon: <Building2 size={20} /> },
  { value: "shop", label: "Shop", icon: <Building2 size={20} /> },
  { value: "showroom", label: "Showroom", icon: <Building2 size={20} /> },
  { value: "warehouse", label: "Warehouse", icon: <Building2 size={20} /> },
  { value: "building", label: "Building", icon: <Building2 size={20} /> },
];

const LAND_TYPES: SelectableOption[] = [
  { value: "residential_plot", label: "Residential Plot", icon: <Landmark size={20} /> },
  { value: "commercial_plot", label: "Commercial Plot", icon: <Landmark size={20} /> },
  { value: "agricultural_land", label: "Agricultural Land", icon: <Landmark size={20} /> },
];

const INDUSTRIAL_TYPES: SelectableOption[] = [
  { value: "factory", label: "Factory", icon: <Factory size={20} /> },
  { value: "industrial_shed", label: "Industrial Shed", icon: <Factory size={20} /> },
  { value: "warehouse", label: "Warehouse", icon: <Factory size={20} /> },
];

const CONFIGURATION_OPTIONS = [
  { value: "1rk", label: "1 RK" },
  { value: "1bhk", label: "1 BHK" },
  { value: "2bhk", label: "2 BHK" },
  { value: "3bhk", label: "3 BHK" },
  { value: "4bhk", label: "4 BHK" },
  { value: "5plus", label: "5+ BHK" },
];



export default function AddLeadSeller() {
  const navigate = useNavigate();
  const { state: wizardState, updateField } = useLeadWizard();
  const [step, setStep] = useState(1);

  const draft = wizardState.draftData;

  const [name, setName] = useState(draft.sellerName || "");
  const [mobile, setMobile] = useState(draft.sellerMobile || "");
  const [altMobile, setAltMobile] = useState(draft.sellerAltMobile || "");
  const [whatsapp, setWhatsapp] = useState(draft.sellerWhatsapp || "");
  const [sameAsMobile, setSameAsMobile] = useState(draft.sellerSameAsMobile || false);
  const [email, setEmail] = useState(draft.sellerEmail || "");

  const [customerType, setCustomerType] = useState<string | null>(draft.sellerCustomerType || null);
  const [leadSource, setLeadSource] = useState<string>(draft.sellerLeadSource || "call");
  const [preferredContact, setPreferredContact] = useState<string[]>(draft.sellerPreferredContact || ["call"]);
  const [priority, setPriority] = useState<string | null>(draft.sellerPriority || "warm");
  const [timeline, setTimeline] = useState<string | null>(draft.sellerTimeline || "1month");

  const [city, setCity] = useState(draft.sellerCity || "");
  const [locality, setLocality] = useState(draft.sellerLocality || "");
  const [remarks, setRemarks] = useState(draft.sellerRemarks || "");

  const [nameError, setNameError] = useState("");
  const [mobileError, setMobileError] = useState("");
  const [typeError, setTypeError] = useState("");

  const [mobileLookupResult, setMobileLookupResult] = useState<"found" | "new" | null>(null);

  const [transactionType, setTransactionType] = useState<string | null>(draft.transactionType || null);
  const [propertyCategory, setPropertyCategory] = useState<string | null>(draft.propertyCategory || null);
  const [propertyType, setPropertyType] = useState<string | null>(draft.propertyType || null);
  const [configuration, setConfiguration] = useState<string[]>(draft.configuration || []);

  const [transError, setTransError] = useState("");
  const [catError, setCatError] = useState("");
  const [typeError2, setTypeError2] = useState("");

  const { show: draftVisible, notify: notifyDraft } = useDraftIndicator();

  const localities = useMemo(() => LOCALITY_MAP[city] || [], [city]);

  const propertyTypeOptions = useMemo(() => {
    switch (propertyCategory) {
      case "residential": return RESIDENTIAL_TYPES;
      case "commercial": return COMMERCIAL_TYPES;
      case "land": return LAND_TYPES;
      case "industrial": return INDUSTRIAL_TYPES;
      default: return [];
    }
  }, [propertyCategory]);

  const showConfiguration = propertyCategory === "residential";

  const isValidStep1 = useMemo(() => {
    return name.trim().length > 0 && mobile.length === 10 && customerType !== null;
  }, [name, mobile, customerType]);

  const isValidStep2 = useMemo(() => {
    return transactionType !== null && propertyCategory !== null && propertyType !== null;
  }, [transactionType, propertyCategory, propertyType]);

  const step3Sections = useMemo(() =>
    propertyType ? getSectionsForType(propertyType) : [],
    [propertyType]
  );

  const step3Errors = useMemo(() => {
    if (!propertyType) return {};
    return getValidationErrors(step3Sections, draft);
  }, [propertyType, draft, step3Sections]);

  const isValidStep3 = useMemo(() => {
    return Object.keys(step3Errors).length === 0 && propertyType !== null;
  }, [step3Errors, propertyType]);

  const step4Sections = useMemo(() =>
    transactionType ? getPricingSectionsForType(transactionType) : [],
    [transactionType]
  );

  const step4Errors = useMemo(() => {
    if (!transactionType) return {};
    return getPricingValidationErrors(step4Sections, draft);
  }, [transactionType, draft, step4Sections]);

  const isValidStep4 = useMemo(() => {
    return Object.keys(step4Errors).length === 0 && transactionType !== null;
  }, [step4Errors, transactionType]);

  const step5Sections = useMemo(() => getReviewSections(draft), [draft]);
  const step5Status = useMemo(() => getReviewValidationStatus(step5Sections), [step5Sections]);

  function onFieldChange(key: string, value: any) {
    switch (key) {
      case "name":
        setName(value);
        setNameError(value.trim() ? "" : "Customer name is required");
        updateField("sellerName", value);
        break;
      case "mobile":
        setMobile(value);
        setMobileError(value.length === 10 ? "" : "Mobile number must be 10 digits");
        updateField("sellerMobile", value);
        break;
      case "altMobile":
        setAltMobile(value);
        updateField("sellerAltMobile", value);
        break;
      case "whatsapp":
        setWhatsapp(value);
        updateField("sellerWhatsapp", value);
        break;
      case "email":
        setEmail(value);
        updateField("sellerEmail", value);
        break;
      case "customerType":
        setCustomerType(value);
        setTypeError("");
        updateField("sellerCustomerType", value);
        break;
      case "leadSource":
        setLeadSource(value);
        updateField("sellerLeadSource", value);
        break;
      case "preferredContact":
        setPreferredContact(value);
        updateField("sellerPreferredContact", value);
        break;
      case "priority":
        setPriority(value);
        updateField("sellerPriority", value);
        break;
      case "timeline":
        setTimeline(value);
        updateField("sellerTimeline", value);
        break;
      case "city":
        setCity(value);
        setLocality("");
        updateField("sellerCity", value);
        updateField("sellerLocality", "");
        break;
      case "locality":
        setLocality(value);
        updateField("sellerLocality", value);
        break;
      case "remarks":
        setRemarks(value);
        updateField("sellerRemarks", value);
        break;
      case "transactionType":
        setTransactionType(value);
        setTransError("");
        updateField("transactionType", value);
        break;
      case "propertyCategory":
        setPropertyCategory(value);
        setPropertyType(null);
        setConfiguration([]);
        setCatError("");
        updateField("propertyCategory", value);
        updateField("propertyType", null);
        updateField("configuration", []);
        break;
      case "propertyType":
        setPropertyType(value);
        setTypeError2("");
        updateField("propertyType", value);
        break;
      case "configuration":
        setConfiguration(value);
        updateField("configuration", value);
        break;
    }
    notifyDraft();
  }

  const handleStep3Change = useCallback((key: string, value: any) => {
    updateField(key, value);
    notifyDraft();
  }, []);

  const handleStep4Change = useCallback((key: string, value: any) => {
    updateField(key, value);
    notifyDraft();
  }, []);

  const handleStep5Change = useCallback((key: string, value: any) => {
    updateField(key, value);
    notifyDraft();
  }, []);

  function handleNext() {
    if (step < SELLER_STEPS.length) {
      setStep(step + 1);
    }
  }

  function handlePrevious() {
    if (step > 1) {
      setStep(step - 1);
    }
  }

  const step1Content = (
    <div className="space-y-6">
      <SectionCard title="Customer Information" description="Basic contact details of the seller">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Input
              label="Customer Name *"
              placeholder="Enter full name"
              value={name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFieldChange("name", e.target.value)}
              error={nameError}
            />
          </div>
          <MobileNumberInput
            label="Mobile Number *"
            value={mobile}
            onChange={(v) => onFieldChange("mobile", v)}
            error={mobileError}
            onLookupResult={(r) => setMobileLookupResult(r)}
          />
          <Input
            label="Alternate Mobile"
            placeholder="9876543210"
            value={altMobile}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFieldChange("altMobile", e.target.value)}
          />
          <Input
            label="WhatsApp Number"
            placeholder="9876543210"
            value={sameAsMobile ? mobile : whatsapp}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFieldChange("whatsapp", e.target.value.replace(/\D/g, "").slice(0, 10))}
            disabled={sameAsMobile}
          />
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={sameAsMobile}
              onChange={(e) => {
                setSameAsMobile(e.target.checked);
                updateField("sellerSameAsMobile", e.target.checked);
              }}
              className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
            />
            Same as Mobile
          </label>
          <Input
            label="Email"
            type="email"
            placeholder="owner@example.com"
            value={email}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFieldChange("email", e.target.value)}
          />
        </div>
      </SectionCard>

      <SectionCard title="Customer Type" description="Select the type of seller">
        <SelectableCardGroup
          options={CUSTOMER_TYPES}
          value={customerType}
          onChange={(v) => onFieldChange("customerType", v)}
          error={typeError}
          required
          layout="grid"
          size="lg"
        />
      </SectionCard>

      <SectionCard title="Lead Source" description="How did this lead come in?">
        <SelectableCardGroup
          options={LEAD_SOURCES}
          value={leadSource}
          onChange={(v) => onFieldChange("leadSource", v)}
          layout="grid"
          size="md"
        />
      </SectionCard>

      <SectionCard title="Preferred Contact" description="How does the customer prefer to be contacted?">
        <ChipSelector
          options={PREFERRED_CONTACT}
          value={preferredContact}
          onChange={(v) => onFieldChange("preferredContact", v)}
          multiple
        />
      </SectionCard>

      <SectionCard title="Priority" description="Lead priority level">
        <SelectableCardGroup
          options={PRIORITY_OPTIONS}
          value={priority}
          onChange={(v) => onFieldChange("priority", v)}
          layout="row"
          size="sm"
        />
      </SectionCard>

      <SectionCard title="Location" description="Property location details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AutocompleteInput
            label="City"
            suggestions={CITIES}
            value={city}
            onChange={(v) => onFieldChange("city", v)}
            placeholder="Search city..."
          />
          <AutocompleteInput
            label="Locality"
            suggestions={localities}
            value={locality}
            onChange={(v) => onFieldChange("locality", v)}
            placeholder="Search locality..."
          />
        </div>
      </SectionCard>

      <SectionCard title="Timeline" description="When does the customer want to sell?">
        <SelectableCardGroup
          options={TIMELINE_OPTIONS}
          value={timeline}
          onChange={(v) => onFieldChange("timeline", v)}
          layout="row"
          size="sm"
        />
      </SectionCard>

      <SectionCard title="Remarks / Notes" description="Additional information about the lead">
        <textarea
          value={remarks}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onFieldChange("remarks", e.target.value)}
          placeholder="Property details, special requirements, follow-up notes..."
          rows={4}
          className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-gray-900 placeholder-gray-400 resize-none"
        />
      </SectionCard>
    </div>
  );

  const step2Content = (
    <div className="space-y-6">
      <SectionCard title="Transaction Type" description="What does the customer want to do with the property?">
        <SelectableCardGroup
          options={TRANSACTION_TYPES}
          value={transactionType}
          onChange={(v) => onFieldChange("transactionType", v)}
          error={transError}
          required
          layout="grid"
          size="lg"
        />
      </SectionCard>

      <SectionCard title="Property Category" description="Select the type of property">
        <SelectableCardGroup
          options={PROPERTY_CATEGORIES}
          value={propertyCategory}
          onChange={(v) => onFieldChange("propertyCategory", v)}
          error={catError}
          required
          layout="grid"
          size="lg"
        />
      </SectionCard>

      {propertyCategory && (
        <div className="animate-fadeIn">
          <SectionCard title="Property Type" description="Select the specific property type">
            <SelectableCardGroup
              options={propertyTypeOptions}
              value={propertyType}
              onChange={(v) => onFieldChange("propertyType", v)}
              error={typeError2}
              required
              layout="grid"
              size="md"
            />
          </SectionCard>
        </div>
      )}

      {showConfiguration && propertyType && (
        <div className="animate-fadeIn">
          <SectionCard title="Configuration" description="Select the configuration (for residential properties)">
            <ChipSelector
              options={CONFIGURATION_OPTIONS}
              value={configuration}
              onChange={(v) => onFieldChange("configuration", v)}
              multiple
            />
          </SectionCard>
        </div>
      )}
    </div>
  );

  const step3Content = (
    <PropertyConfigurationRenderer
      values={draft}
      onChange={handleStep3Change}
      errors={step3Errors}
      sections={step3Sections}
    />
  );

  const step4Content = (
    <PropertyPricingRenderer
      values={draft}
      onChange={handleStep4Change}
      errors={step4Errors}
      sections={step4Sections}
    />
  );

  const step5Content = (
    <ReviewRenderer
      sections={step5Sections}
      status={step5Status}
    />
  );

  function renderWizard() {
    if (step === 1) {
      return (
        <WizardLayout
          title="Seller Lead"
          subtitle={`Step 1 of ${SELLER_STEPS.length} — ${SELLER_STEPS[0]?.label}`}
          currentStep={1}
          totalSteps={SELLER_STEPS.length}
          onNext={handleNext}
          onPrevious={undefined}
          onSaveDraft={() => notifyDraft()}
          disableNext={!isValidStep1}
          disablePrevious={true}
          nextLabel="Continue"
        >
          {step1Content}
        </WizardLayout>
      );
    }

    if (step === 2) {
      return (
        <WizardLayout
          title="Seller Lead"
          subtitle={`Step 2 of ${SELLER_STEPS.length} — ${SELLER_STEPS[1]?.label}`}
          currentStep={2}
          totalSteps={SELLER_STEPS.length}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onSaveDraft={() => notifyDraft()}
          disableNext={!isValidStep2}
          disablePrevious={false}
          nextLabel="Continue"
        >
          {step2Content}
        </WizardLayout>
      );
    }

    if (step === 3) {
      return (
        <WizardLayout
          title="Seller Lead"
          subtitle={`Step 3 of ${SELLER_STEPS.length} — ${SELLER_STEPS[2]?.label}`}
          currentStep={3}
          totalSteps={SELLER_STEPS.length}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onSaveDraft={() => notifyDraft()}
          disableNext={!isValidStep3}
          disablePrevious={false}
          nextLabel="Continue"
        >
          {step3Content}
        </WizardLayout>
      );
    }

    if (step === 4) {
      return (
        <WizardLayout
          title="Seller Lead"
          subtitle={`Step 4 of ${SELLER_STEPS.length} — ${SELLER_STEPS[3]?.label}`}
          currentStep={4}
          totalSteps={SELLER_STEPS.length}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onSaveDraft={() => notifyDraft()}
          disableNext={!isValidStep4}
          disablePrevious={false}
          nextLabel="Continue"
        >
          {step4Content}
        </WizardLayout>
      );
    }

    if (step === 5) {
      return (
        <WizardLayout
          title="Seller Lead"
          subtitle={`Step 5 of ${SELLER_STEPS.length} — ${SELLER_STEPS[4]?.label}`}
          currentStep={5}
          totalSteps={SELLER_STEPS.length}
          onNext={() => {
            console.log("Create Lead Payload:", draft);
            alert("Lead created successfully! (UI Only Demo)");
          }}
          onPrevious={handlePrevious}
          onSaveDraft={() => notifyDraft()}
          disableNext={false}
          disablePrevious={false}
          nextLabel="Submit Lead"
        >
          {step5Content}
        </WizardLayout>
      );
    }

    return (
      <WizardLayout
        title="Seller Lead"
        subtitle={`Step ${step} of ${SELLER_STEPS.length} — ${SELLER_STEPS[step - 1]?.label}`}
        currentStep={step}
        totalSteps={SELLER_STEPS.length}
        onNext={handleNext}
        onPrevious={handlePrevious}
        onSaveDraft={() => notifyDraft()}
        disableNext={false}
        disablePrevious={false}
        nextLabel="Continue"
      >
        <div>Unknown Step</div>
      </WizardLayout>
    );
  }
  return (
    <div className="space-y-4">
      <DraftSavedIndicator visible={draftVisible} />
      <nav className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
        <button onClick={() => navigate("/dashboard")} className="hover:text-orange-600 transition-colors">Dashboard</button>
        <span>&gt;</span>
        <button onClick={() => navigate("/add-lead")} className="hover:text-orange-600 transition-colors">Add Lead</button>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">Seller Lead</span>
        <span>&gt;</span>
        <span className="text-gray-900 font-medium">{SELLER_STEPS[step - 1]?.label}</span>
      </nav>

      {renderWizard()}
    </div>
  );
}
