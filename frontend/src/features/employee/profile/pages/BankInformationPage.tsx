import ProfileTable from "../components/ProfileTable";
 
import { useProfile } from "../hooks/useProfile";
 
export default function BankInformationPage() {
 const { profileInfo, isLoading, isError } = useProfile();
 
 if (isLoading) {
 return (
 <div className="p-4 text-slate-500 sm:p-6">
 Loading bank information...
 </div>
 );
 }
 
 if (isError || !profileInfo) {
 return (
 <div className="p-4 text-red-500 sm:p-6">
 Failed to load bank information.
 </div>
 );
 }
 
 const bankSection = profileInfo.sections.find(
 (section) => section.title === "Bank Details"
 );
 
 if (!bankSection || !bankSection.fields?.length) {
 return (
 <div className="w-full rounded-xl border border-[#1F2937] bg-white px-4 py-10 text-center text-slate-500">
 No records found.
 </div>
 );
 }
 
 const formattedBankSection = {
 ...bankSection,
 records: [
 {
 fields: bankSection.fields,
 },
 ],
 };
 
 return (
 <div className="w-full min-w-0">
 <ProfileTable section={formattedBankSection} />
 </div>
 );
}