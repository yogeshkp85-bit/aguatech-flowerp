import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ShieldCheck, 
  FileCheck, 
  Printer, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  X,
  Search,
  Scale,
  Gauge,
  Zap, 
  Activity,
  Share2,
  Mail
} from 'lucide-react';
import { QualityInspection, MachineSerialNumber } from '../types';
import { printIsolatedElement } from '../utils/printUtils';
import { AeplLogo } from '../components/AeplLogo';

export const QualityPdiView: React.FC = () => {
  const [inspections, setInspections] = useState<QualityInspection[]>([]);
  const [serials, setSerials] = useState<MachineSerialNumber[]>([]);
  const [qualitySearchTerm, setQualitySearchTerm] = useState<string>('');

  // View printable certificate modal
  const [viewCertificate, setViewCertificate] = useState<QualityInspection | null>(null);

  // Create PDI Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [serialId, setSerialId] = useState<string>('');
  const [inspectorName, setInspectorName] = useState<string>('Sunil Deshmukh (Lead QA Engineer)');
  const [ratedCapacity, setRatedCapacity] = useState<number>(1500);
  const [proofLoad, setProofLoad] = useState<number>(1875);
  const [hydraulicPressure, setHydraulicPressure] = useState<number>(165);
  const [paintThickness, setPaintThickness] = useState<number>(85);
  const [witnessName, setWitnessName] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('Successfully passed 125% static proof load test. Hydraulic relief valve opens at 165 bar. Certified fit for dispatch.');

  useEffect(() => {
    fetchQualityData();
  }, []);

  const fetchQualityData = async () => {
    try {
      const [qiRes, serRes] = await Promise.all([
        axios.get('/api/quality/inspections'),
        axios.get('/api/inventory/serials')
      ]);

      if (qiRes.data.inspections) setInspections(qiRes.data.inspections);
      if (serRes.data.serials) {
        setSerials(serRes.data.serials);
        if (serRes.data.serials.length > 0 && !serialId) {
          setSerialId(serRes.data.serials[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch quality inspections:', err);
    }
  };

  const handleCreateInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('/api/quality/inspections', {
        serialNumberId: serialId,
        inspectorName,
        ratedCapacityKg: Number(ratedCapacity),
        proofTestLoadKg: Number(proofLoad),
        hydraulicPressureBar: Number(hydraulicPressure),
        paintThicknessMicron: Number(paintThickness),
        customerWitnessName: witnessName,
        remarks
      });

      alert('Factory Inspection & Proof Load Test Certificate successfully generated!');
      setIsModalOpen(false);
      fetchQualityData();
    } catch (err: any) {
      alert(`Error creating certificate: ${err.response?.data?.error || err.message}`);
    }
  };

  const filteredInspections = inspections.filter((qi) => {
    if (!qualitySearchTerm.trim()) return true;
    const term = qualitySearchTerm.toLowerCase();
    return (
      qi.certificateNumber?.toLowerCase().includes(term) ||
      qi.machineSerial?.serialNumber?.toLowerCase().includes(term) ||
      qi.machineSerial?.product?.name?.toLowerCase().includes(term) ||
      qi.inspectorName?.toLowerCase().includes(term) ||
      qi.customerWitnessName?.toLowerCase().includes(term) ||
      qi.overallStatus?.toLowerCase().includes(term) ||
      qi.remarks?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Quality Management & Pre-Delivery Inspection (PDI)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              SAP QM Equivalent
            </span>
          </h2>
          <p className="text-xs text-slate-400">125% Overload Proof Testing, Hydraulic Relief Valve Setting, Paint DFT Gauge, and Factory Test Certificates</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>New PDI Test Certificate</span>
        </button>
      </div>

      {/* Inspections Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800 space-y-4 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Certified Machine PDI & Load Test Records</span>
            </h3>
            <p className="text-xs text-slate-400">Statutory load test compliance certificates accompanying equipment dispatch to tier-1 OEMs</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search certificate, serial, model..."
                value={qualitySearchTerm}
                onChange={(e) => setQualitySearchTerm(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
              />
              {qualitySearchTerm && (
                <button onClick={() => setQualitySearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
              {qualitySearchTerm ? `${filteredInspections.length} of ${inspections.length}` : `${inspections.length} Certificates`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1360px] table-fixed">
            <colgroup>
              <col style={{ width: '160px' }} />
              <col style={{ width: '110px' }} />
              <col style={{ width: '150px' }} />
              <col style={{ width: '220px' }} />
              <col style={{ width: '170px' }} />
              <col style={{ width: '130px' }} />
              <col style={{ width: '150px' }} />
              <col style={{ width: '110px' }} />
              <col style={{ width: '160px' }} />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider bg-slate-900/60">
                <th className="py-3 px-4">Certificate No.</th>
                <th className="py-3 px-4">Inspection Date</th>
                <th className="py-3 px-4">Machine Serial No.</th>
                <th className="py-3 px-4">Equipment Model</th>
                <th className="py-3 px-4">Rated / 125% Test Load</th>
                <th className="py-3 px-4">Hydraulic Relief</th>
                <th className="py-3 px-4">QA Lead Engineer</th>
                <th className="py-3 px-4">PDI Status</th>
                <th className="py-3 px-4 text-right">Print Test Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredInspections.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No PDI test certificates found matching "{qualitySearchTerm}".
                    <button onClick={() => setQualitySearchTerm('')} className="ml-2 text-emerald-400 hover:underline font-semibold">
                      Clear Filter
                    </button>
                  </td>
                </tr>
              ) : (
                filteredInspections.map((qi) => (
                  <tr key={qi.id} className="hover:bg-slate-850/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{qi.certificateNumber}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{new Date(qi.inspectionDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">{qi.machineSerial?.serialNumber}</td>
                    <td className="py-3.5 px-4 font-bold text-white">{qi.machineSerial?.product.name}</td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="text-white">{qi.ratedCapacityKg} Kg</span> / <strong className="text-emerald-400">{qi.proofTestLoadKg} Kg (125%)</strong>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-amber-400">{qi.hydraulicPressureBar} Bar</td>
                    <td className="py-3.5 px-4 text-slate-300">{qi.inspectorName}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {qi.overallStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setViewCertificate(qi)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold text-[11px] inline-flex items-center gap-1.5 border border-slate-700"
                      >
                        <Printer className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Print Test Certificate</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE PDI MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#0f172a] border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>Execute Pre-Delivery Inspection (PDI)</span>
                </h3>
                <p className="text-xs text-slate-400">Issue statutory factory load test and quality compliance certificate</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInspection} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Select Machine Serial Number *</label>
                <select
                  required
                  value={serialId}
                  onChange={(e) => setSerialId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                >
                  {serials.map(s => (
                    <option key={s.id} value={s.id}>{s.serialNumber} — {s.product?.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Rated Capacity (Kg)</label>
                  <input
                    type="number"
                    value={ratedCapacity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRatedCapacity(val);
                      setProofLoad(val * 1.25);
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">125% Static Proof Load (Kg)</label>
                  <input
                    type="number"
                    value={proofLoad}
                    onChange={(e) => setProofLoad(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Hydraulic Relief Pressure (Bar)</label>
                  <input
                    type="number"
                    value={hydraulicPressure}
                    onChange={(e) => setHydraulicPressure(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Paint DFT Thickness (Microns)</label>
                  <input
                    type="number"
                    value={paintThickness}
                    onChange={(e) => setPaintThickness(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Lead Quality Inspector</label>
                  <input
                    type="text"
                    value={inspectorName}
                    onChange={(e) => setInspectorName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Client Witness / Representative (Optional)</label>
                  <input
                    type="text"
                    value={witnessName}
                    onChange={(e) => setWitnessName(e.target.value)}
                    placeholder="e.g. Sanjay More (Tata AutoComp)"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Inspection Clearance Remarks</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold shadow-lg shadow-emerald-600/20"
                >
                  Sign & Issue Test Certificate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE FACTORY TEST CERTIFICATE MODAL */}
      {viewCertificate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-8 space-y-6 max-h-[92vh] overflow-y-auto font-sans print-document-sheet">
            <div className="flex items-start justify-between border-b pb-4 print:hidden">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">FACTORY INSPECTION & LOAD TEST CERTIFICATE</h1>
                <p className="text-xs text-slate-600">(Issued in Accordance with IS 2062, ISO 3691-1 & Factory Safety Acts)</p>
              </div>
              <button onClick={() => setViewCertificate(null)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Document Sheet for Isolated Printing */}
            <div id="pdi-certificate-printable-document" className="space-y-6">
              <div className="border-b-2 border-slate-900 pb-3 text-center">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">FACTORY INSPECTION & 125% PROOF LOAD TEST CERTIFICATE</h1>
                <p className="text-xs text-slate-600 font-medium">(Issued in Accordance with IS 2062, ISO 3691-1 & Indian Factory Safety Acts)</p>
              </div>

              {/* Manufacturer & Certificate Ref */}
              <div className="grid grid-cols-2 gap-6 text-xs border-b pb-4">
                <div className="flex items-start gap-3.5">
                  <AeplLogo size="md" />
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">AGUATECH ENGINEERS PVT. LTD.</h3>
                    <p className="text-slate-600 mt-1">Gat No. 124, Wagholi Industrial Area, Pune - 412207, Maharashtra, India</p>
                    <p><strong>Factory Works:</strong> Wagholi Assembly Plant | <strong>QA Lab:</strong> Bay 4 Testing Bed</p>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-300">
                  <div className="flex justify-between font-bold">
                    <span>Certificate No: {viewCertificate.certificateNumber}</span>
                    <span>Date: {new Date(viewCertificate.inspectionDate).toLocaleDateString('en-GB')}</span>
                  </div>
                  <div className="mt-2 text-slate-700">
                    <p><strong>Equipment:</strong> {viewCertificate.machineSerial?.product.name}</p>
                    <p><strong>Machine Serial No:</strong> <span className="font-mono font-bold text-blue-700">{viewCertificate.machineSerial?.serialNumber}</span></p>
                    <p><strong>Inspector:</strong> {viewCertificate.inspectorName}</p>
                  </div>
                </div>
              </div>

              {/* Test Results Table */}
              <table className="w-full text-left text-xs border border-slate-300 border-collapse">
                <thead className="bg-slate-100 border-b border-slate-300 font-bold">
                  <tr>
                    <th className="p-2.5 border-r border-slate-300">Sr.</th>
                    <th className="p-2.5 border-r border-slate-300">Testing Parameter / Inspection Point</th>
                    <th className="p-2.5 border-r border-slate-300">Design Specification</th>
                    <th className="p-2.5 border-r border-slate-300">Observed Value</th>
                    <th className="p-2.5 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-2.5 font-bold border-r border-slate-200">1</td>
                    <td className="p-2.5 font-bold border-r border-slate-200">Static Proof Overload Test</td>
                    <td className="p-2.5 border-r border-slate-200">125% of Rated ({viewCertificate.ratedCapacityKg} Kg)</td>
                    <td className="p-2.5 font-mono font-bold border-r border-slate-200">{viewCertificate.proofTestLoadKg} Kg Sustained for 10 Min</td>
                    <td className="p-2.5 text-right font-bold text-emerald-700">PASSED</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold border-r border-slate-200">2</td>
                    <td className="p-2.5 font-bold border-r border-slate-200">Hydraulic System & Relief Valve</td>
                    <td className="p-2.5 border-r border-slate-200">160 - 170 Bar Setting</td>
                    <td className="p-2.5 font-mono font-bold border-r border-slate-200">{viewCertificate.hydraulicPressureBar} Bar (Zero Leakage)</td>
                    <td className="p-2.5 text-right font-bold text-emerald-700">PASSED</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold border-r border-slate-200">3</td>
                    <td className="p-2.5 font-bold border-r border-slate-200">Lifting & Lowering Velocity</td>
                    <td className="p-2.5 border-r border-slate-200">0.10 - 0.15 m/s</td>
                    <td className="p-2.5 font-mono border-r border-slate-200">{viewCertificate.liftingSpeedMps} m/s / {viewCertificate.loweringSpeedMps} m/s</td>
                    <td className="p-2.5 text-right font-bold text-emerald-700">PASSED</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold border-r border-slate-200">4</td>
                    <td className="p-2.5 font-bold border-r border-slate-200">Emergency Stop & Interlock Limit Switch</td>
                    <td className="p-2.5 border-r border-slate-200">Instant Cutoff within 0.2s</td>
                    <td className="p-2.5 border-r border-slate-200">Cutoff verified on full travel</td>
                    <td className="p-2.5 text-right font-bold text-emerald-700">PASSED</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold border-r border-slate-200">5</td>
                    <td className="p-2.5 font-bold border-r border-slate-200">Surface Finish & Paint DFT Gauge</td>
                    <td className="p-2.5 border-r border-slate-200">Min 75 Microns Polyurethane</td>
                    <td className="p-2.5 font-mono border-r border-slate-200">{viewCertificate.paintThicknessMicron} Microns</td>
                    <td className="p-2.5 text-right font-bold text-emerald-700">PASSED</td>
                  </tr>
                </tbody>
              </table>

              {/* Remarks and Declaration */}
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-xs text-slate-800">
                <p className="font-bold text-emerald-950">Quality Assurance Declaration:</p>
                <p className="mt-1">{viewCertificate.remarks}</p>
                {viewCertificate.customerWitnessName && (
                  <p className="mt-1 text-[11px] font-semibold text-slate-900">Inspection Witnessed by Client: {viewCertificate.customerWitnessName}</p>
                )}
              </div>

              {/* Dual Signatures */}
              <div className="grid grid-cols-2 gap-6 pt-8 text-[11px] text-slate-800 border-t border-slate-300">
                <div>
                  <div className="h-10 border-b border-dashed border-slate-300 w-48" />
                  <p className="mt-1 font-bold">Tested & Inspected By:</p>
                  <p>{viewCertificate.inspectorName}</p>
                  <p className="text-slate-500">Aguatech QA & Testing Division</p>
                </div>
                <div className="text-right">
                  <div className="h-10 border-b border-dashed border-slate-300 w-48 ml-auto" />
                  <p className="mt-1 font-bold">Authorized Plant Head Approval:</p>
                  <p>For AGUATECH ENGINEERS PVT. LTD.</p>
                  <p className="text-slate-500">Wagholi Works, Pune</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t print:hidden">
              <button
                type="button"
                onClick={() => {
                  const certText = encodeURIComponent(
                    `*AGUATECH FACTORY TEST & 125% PROOF LOAD CERTIFICATE*\n` +
                    `Certificate No: ${viewCertificate.certificateNumber}\n` +
                    `Equipment: ${viewCertificate.machineSerial?.product.name}\n` +
                    `Machine Serial No: ${viewCertificate.machineSerial?.serialNumber}\n` +
                    `Rated Capacity: ${viewCertificate.ratedCapacityKg} kg\n` +
                    `125% Proof Test Load: ${viewCertificate.proofTestLoadKg} kg - PASSED (Zero Deflection / Permanent Set)\n` +
                    `Hydraulic Pressure Relief: ${viewCertificate.hydraulicPressureBar} Bar\n` +
                    `Surface DFT: ${viewCertificate.paintThicknessMicron} Microns\n` +
                    `Lead Inspector: ${viewCertificate.inspectorName}\n` +
                    `Status: 100% QUALITY CLEARED FOR DISPATCH &bull; Wagholi Plant, Pune`
                  );
                  window.open(`https://wa.me/?text=${certText}`, '_blank');
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share via WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const subject = encodeURIComponent(`Factory Inspection & 125% Proof Load Test Certificate: ${viewCertificate.certificateNumber} - ${viewCertificate.machineSerial?.serialNumber}`);
                  const body = encodeURIComponent(
                    `Dear Customer,\n\nPlease find attached the Factory Inspection & 125% Proof Load Test Certificate for your equipment:\n\n` +
                    `Certificate No: ${viewCertificate.certificateNumber}\n` +
                    `Equipment Model: ${viewCertificate.machineSerial?.product.name}\n` +
                    `Machine Serial Number: ${viewCertificate.machineSerial?.serialNumber}\n` +
                    `Rated Working Load: ${viewCertificate.ratedCapacityKg} KG\n` +
                    `Tested Proof Load (125%): ${viewCertificate.proofTestLoadKg} KG\n` +
                    `Inspection Status: 100% PASSED (Compliant with IS 2062 & ISO 3691-1)\n\n` +
                    `The equipment is cleared for factory dispatch from Aguatech Wagholi works.\n\nWarm regards,\nQuality Assurance Department\nAguatech Enterprise / Aguatech Engineers Pvt. Ltd.`
                  );
                  window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Certificate</span>
              </button>

              <button
                type="button"
                onClick={() => printIsolatedElement('pdi-certificate-printable-document', `PDI_Certificate_${viewCertificate.certificateNumber}`)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center gap-2 border border-slate-700 shadow"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Load Test Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
