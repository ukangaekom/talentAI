import React, { useState, useEffect, useCallback } from 'react';
import { User, Organization, Applicant, Job, JobApplication } from './types';
import { generateJobRequirements, analyzeApplicantFit } from './services/geminiService';
import { Button } from './components/Button';
import { Input, TextArea } from './components/Input';
import { 
  Briefcase, 
  User as UserIcon, 
  Building2, 
  LogOut, 
  Sparkles, 
  MapPin, 
  CheckCircle,
  FileText,
  Upload,
  Calendar,
  GraduationCap
} from 'lucide-react';

const App: React.FC = () => {
  // --- STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  
  // Navigation / Views
  const [currentView, setCurrentView] = useState<'LANDING' | 'AUTH' | 'DASHBOARD' | 'PROFILE'>('LANDING');
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [userTypeForAuth, setUserTypeForAuth] = useState<'ORGANIZATION' | 'APPLICANT'>('APPLICANT');

  // Login State
  const [loginEmail, setLoginEmail] = useState('');

  // Applicant Registration State
  const [registerForm, setRegisterForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    gender: 'Male',
    address: '',
    qualification: '',
    dateOfBirth: '',
    desiredJob: ''
  });

  // Organization Registration State
  const [orgRegisterForm, setOrgRegisterForm] = useState({
    email: '',
    name: '',
    description: '',
    address: '',
    phone: '',
    website: '',
    industry: '',
    password: ''
  });
  
  // Org Job Post Form
  const [newJob, setNewJob] = useState<Partial<Job>>({ minAge: 18, maxAge: 65 });
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Applicant Profile Form (for editing)
  const [applicantForm, setApplicantForm] = useState<Partial<Applicant>>({});
  const [cvFile, setCvFile] = useState<File | null>(null);

  // --- HANDLERS ---

  const calculateAge = (dob: string): number => {
    if (!dob) return 0;
    const birthDate = new Date(dob);
    const ageDifMs = Date.now() - birthDate.getTime();
    const ageDate = new Date(ageDifMs); // miliseconds from epoch
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (authMode === 'LOGIN') {
      // Login Logic
      const id = loginEmail.replace(/\W/g, '');
      const user: User = {
        id,
        email: loginEmail,
        type: userTypeForAuth,
        name: userTypeForAuth === 'ORGANIZATION' ? 'Demo Corp' : 'John Doe'
      };
      
      if (user.type === 'APPLICANT') {
        // Mock existing applicant
        const existingApplicant = { 
          ...user, 
          firstName: 'John',
          lastName: 'Doe',
          phone: '', 
          nin: '', 
          age: 25, 
          skills: [],
          gender: 'Male',
          address: '123 Main St',
          qualification: 'B.Sc',
          dateOfBirth: '1998-01-01',
          desiredJob: 'Developer'
        } as Applicant;
        setCurrentUser(existingApplicant);
        setApplicantForm(existingApplicant);
      } else {
        // Mock existing organization
        const existingOrg: Organization = {
            id: user.id,
            email: user.email,
            type: 'ORGANIZATION',
            name: 'Demo Corp',
            industry: 'Technology',
            description: 'A leading tech company.',
            address: '123 Tech Lane',
            phone: '555-0123',
            website: 'https://demo.corp'
        };
        setCurrentUser(existingOrg);
      }
    } else {
      // Registration Logic
      if (userTypeForAuth === 'APPLICANT') {
        const id = registerForm.email.replace(/\W/g, '');
        const age = calculateAge(registerForm.dateOfBirth);
        
        const newApplicant: Applicant = {
          id,
          type: 'APPLICANT',
          email: registerForm.email,
          name: `${registerForm.firstName} ${registerForm.lastName}`,
          firstName: registerForm.firstName,
          lastName: registerForm.lastName,
          phone: registerForm.phone,
          gender: registerForm.gender,
          address: registerForm.address,
          qualification: registerForm.qualification,
          dateOfBirth: registerForm.dateOfBirth,
          age: age,
          desiredJob: registerForm.desiredJob,
          nin: '', // To be filled in profile
          skills: [],
          cvBase64: undefined,
          cvMimeType: undefined
        };
        
        setCurrentUser(newApplicant);
        setApplicantForm(newApplicant);
      } else {
        // Org Registration
        const id = orgRegisterForm.email.replace(/\W/g, '');
        const newOrg: Organization = {
          id,
          type: 'ORGANIZATION',
          email: orgRegisterForm.email,
          name: orgRegisterForm.name,
          description: orgRegisterForm.description,
          address: orgRegisterForm.address,
          phone: orgRegisterForm.phone,
          website: orgRegisterForm.website,
          industry: orgRegisterForm.industry
        };
        setCurrentUser(newOrg);
      }
    }
    
    setCurrentView('DASHBOARD');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('LANDING');
    setLoginEmail('');
    setRegisterForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      gender: 'Male',
      address: '',
      qualification: '',
      dateOfBirth: '',
      desiredJob: ''
    });
    setOrgRegisterForm({
      email: '',
      name: '',
      description: '',
      address: '',
      phone: '',
      website: '',
      industry: '',
      password: ''
    });
  };

  const handlePostJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.type !== 'ORGANIZATION') return;

    const job: Job = {
      id: `j${Date.now()}`,
      orgId: currentUser.id,
      orgName: currentUser.name,
      title: newJob.title || 'Untitled',
      location: newJob.location || 'Remote',
      requirements: newJob.requirements || '',
      minAge: newJob.minAge || 18,
      maxAge: newJob.maxAge || 65,
      postedAt: Date.now(),
      applicants: []
    };

    setJobs(prev => [job, ...prev]);
    setNewJob({ minAge: 18, maxAge: 65 }); // Reset
    alert("Job posted successfully!");
  };

  const handleGenerateRequirements = async () => {
    if (!newJob.title || !newJob.location) {
      alert("Please fill in Role Name and Location first.");
      return;
    }
    setIsGeneratingAI(true);
    const requirements = await generateJobRequirements(newJob.title, newJob.location, 'General');
    setNewJob(prev => ({ ...prev, requirements }));
    setIsGeneratingAI(false);
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.type !== 'APPLICANT') return;

    const updatedUser: Applicant = {
      ...(currentUser as Applicant),
      ...applicantForm,
      name: `${applicantForm.firstName} ${applicantForm.lastName}`
    } as Applicant;

    // Recalculate age if DOB changed
    if (applicantForm.dateOfBirth) {
      updatedUser.age = calculateAge(applicantForm.dateOfBirth);
    }

    setCurrentUser(updatedUser);
    setCurrentView('DASHBOARD');
    alert("Profile updated!");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCvFile(file);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setApplicantForm(prev => ({
          ...prev,
          cvBase64: reader.result as string,
          cvMimeType: file.type
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApply = async (job: Job) => {
    if (!currentUser || currentUser.type !== 'APPLICANT') return;
    const applicant = currentUser as Applicant;

    if (!applicant.nin || !applicant.cvBase64) {
      alert("Please complete your profile (NIN and CV) before applying.");
      setCurrentView('PROFILE');
      return;
    }

    if (applicant.age < job.minAge || applicant.age > job.maxAge) {
      if (!window.confirm(`This job requires age between ${job.minAge}-${job.maxAge}. You are ${applicant.age}. Apply anyway?`)) {
        return;
      }
    }

    const confirmApply = window.confirm(`Apply for ${job.title} at ${job.orgName}?`);
    if (!confirmApply) return;

    // AI Analysis
    const aiResult = await analyzeApplicantFit(job, applicant);

    const application: JobApplication = {
      id: `app${Date.now()}`,
      jobId: job.id,
      applicantId: applicant.id,
      appliedAt: Date.now(),
      status: 'PENDING',
      aiMatchScore: aiResult.score,
      aiAnalysis: aiResult.analysis
    };

    setApplications(prev => [...prev, application]);
    setJobs(prev => prev.map(j => j.id === job.id ? { ...j, applicants: [...j.applicants, applicant.id] } : j));
    
    alert(`Application Sent! AI Match Score: ${aiResult.score}/100\nAI Note: ${aiResult.analysis}`);
  };

  // --- VIEWS ---

  const renderLanding = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 p-6">
      <div className="max-w-4xl w-full text-center space-y-8">
        <h1 className="text-5xl font-extrabold text-slate-900 tracking-tight">
          Talent<span className="text-indigo-600">AI</span>
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto">
          The next-generation hiring platform powered by Gemini AI. 
          Smart job matching, instant requirement generation, and automated candidate analysis.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-6 justify-center mt-12">
          <div className="bg-white p-8 rounded-2xl shadow-xl hover:shadow-2xl transition-shadow cursor-pointer border border-slate-100 flex-1 max-w-sm"
               onClick={() => { setUserTypeForAuth('ORGANIZATION'); setCurrentView('AUTH'); }}>
            <Building2 className="w-12 h-12 text-indigo-600 mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">For Organizations</h3>
            <p className="text-slate-500">Post jobs, automate descriptions, and find top talent efficiently.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-xl hover:shadow-2xl transition-shadow cursor-pointer border border-slate-100 flex-1 max-w-sm"
               onClick={() => { setUserTypeForAuth('APPLICANT'); setCurrentView('AUTH'); }}>
            <UserIcon className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">For Applicants</h3>
            <p className="text-slate-500">Create your profile, upload your CV, and get matched to your dream job.</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAuth = () => (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className={`bg-white p-8 rounded-xl shadow-lg w-full border border-slate-200 ${authMode === 'REGISTER' ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-800">
            {authMode === 'LOGIN' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-slate-500 mt-2">
            {userTypeForAuth === 'ORGANIZATION' ? 'Organization Portal' : 'Applicant Portal'}
          </p>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          
          {authMode === 'LOGIN' ? (
            <>
              <Input 
                label="Email Address" 
                type="email" 
                placeholder="you@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
              <Input 
                label="Password" 
                type="password" 
                placeholder="••••••••"
                required
              />
            </>
          ) : (
            <>
              {userTypeForAuth === 'APPLICANT' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input 
                    label="First Name" 
                    value={registerForm.firstName}
                    onChange={(e) => setRegisterForm({...registerForm, firstName: e.target.value})}
                    required
                  />
                  <Input 
                    label="Last Name" 
                    value={registerForm.lastName}
                    onChange={(e) => setRegisterForm({...registerForm, lastName: e.target.value})}
                    required
                  />
                  <Input 
                    label="Email Address" 
                    type="email"
                    className="md:col-span-2"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                    required
                  />
                  <Input 
                    label="Phone" 
                    type="tel"
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm({...registerForm, phone: e.target.value})}
                    required
                  />
                  <div className="flex flex-col gap-1 mb-4">
                    <label className="text-sm font-semibold text-slate-700">Gender</label>
                    <select 
                      className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={registerForm.gender}
                      onChange={(e) => setRegisterForm({...registerForm, gender: e.target.value})}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <Input 
                    label="Date of Birth" 
                    type="date"
                    value={registerForm.dateOfBirth}
                    onChange={(e) => setRegisterForm({...registerForm, dateOfBirth: e.target.value})}
                    required
                  />
                   <Input 
                    label="Qualification" 
                    placeholder="e.g. B.Sc, B.Engr"
                    value={registerForm.qualification}
                    onChange={(e) => setRegisterForm({...registerForm, qualification: e.target.value})}
                    required
                  />
                  <Input 
                    label="Address" 
                    className="md:col-span-2"
                    value={registerForm.address}
                    onChange={(e) => setRegisterForm({...registerForm, address: e.target.value})}
                    required
                  />
                  <Input 
                    label="Desired Job" 
                    className="md:col-span-2"
                    placeholder="e.g. Software Developer"
                    value={registerForm.desiredJob}
                    onChange={(e) => setRegisterForm({...registerForm, desiredJob: e.target.value})}
                    required
                  />
                  <Input 
                    label="Password" 
                    type="password"
                    className="md:col-span-2"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                    required
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <Input 
                    label="Organization Name" 
                    className="md:col-span-2"
                    value={orgRegisterForm.name}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, name: e.target.value})}
                    required
                  />
                   <Input 
                    label="Email Address" 
                    type="email" 
                    value={orgRegisterForm.email}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, email: e.target.value})}
                    required
                  />
                  <Input 
                    label="Phone" 
                    type="tel" 
                    value={orgRegisterForm.phone}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, phone: e.target.value})}
                    required
                  />
                   <Input 
                    label="Website" 
                    placeholder="https://..."
                    value={orgRegisterForm.website}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, website: e.target.value})}
                    required
                  />
                   <Input 
                    label="Industry" 
                    placeholder="e.g. Technology, Health"
                    value={orgRegisterForm.industry}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, industry: e.target.value})}
                    required
                  />
                  <Input 
                    label="Address" 
                    className="md:col-span-2"
                    value={orgRegisterForm.address}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, address: e.target.value})}
                    required
                  />
                  <div className="md:col-span-2">
                    <label className="text-sm font-semibold text-slate-700 block mb-1">Description</label>
                    <textarea 
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none h-24"
                      placeholder="Brief description of the organization..."
                      value={orgRegisterForm.description}
                      onChange={(e) => setOrgRegisterForm({...orgRegisterForm, description: e.target.value})}
                      required
                    />
                  </div>
                   <Input 
                    label="Password" 
                    type="password" 
                    className="md:col-span-2"
                    value={orgRegisterForm.password}
                    onChange={(e) => setOrgRegisterForm({...orgRegisterForm, password: e.target.value})}
                    required
                  />
                </div>
              )}
            </>
          )}
          
          <Button type="submit" className="w-full justify-center mt-6">
            {authMode === 'LOGIN' ? 'Sign In' : 'Sign Up'}
          </Button>
        </form>

        <div className="mt-6 text-center space-y-2">
          <button 
             onClick={() => setAuthMode(authMode === 'LOGIN' ? 'REGISTER' : 'LOGIN')}
             className="text-indigo-600 text-sm font-semibold hover:underline block w-full"
          >
            {authMode === 'LOGIN' ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
          </button>
          
          <button 
            onClick={() => setCurrentView('LANDING')}
            className="text-sm text-slate-500 hover:text-indigo-600"
          >
            &larr; Back to Role Selection
          </button>
        </div>
      </div>
    </div>
  );

  const renderOrgDashboard = () => (
    <div className="space-y-8">
      {/* Organization Profile Overview (Simple) */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{currentUser?.name}</h2>
          <div className="text-slate-500 text-sm space-y-1 mt-2">
            <p className="flex items-center gap-2"><Briefcase className="w-4 h-4"/> {(currentUser as Organization).industry}</p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4"/> {(currentUser as Organization).address}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-medium">
            Organization Account
          </span>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-600" />
          Post a New Job
        </h2>
        <form onSubmit={handlePostJob} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4 md:col-span-2">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <Input 
                label="Job Role Name" 
                placeholder="e.g. Senior Frontend Engineer" 
                value={newJob.title || ''}
                onChange={e => setNewJob({...newJob, title: e.target.value})}
                required
              />
              <Input 
                label="Location" 
                placeholder="e.g. Remote, London, UK" 
                value={newJob.location || ''}
                onChange={e => setNewJob({...newJob, location: e.target.value})}
                required
              />
             </div>
          </div>
          
          <div className="md:col-span-2 relative">
             <div className="flex justify-between items-end mb-1">
               <label className="text-sm font-semibold text-slate-700">Job Requirements</label>
               <button 
                type="button"
                onClick={handleGenerateRequirements}
                disabled={isGeneratingAI}
                className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-100 flex items-center gap-1 transition-colors disabled:opacity-50"
               >
                 <Sparkles className="w-3 h-3" />
                 {isGeneratingAI ? 'Generating...' : 'AI Generate'}
               </button>
             </div>
             <textarea 
               className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none h-32"
               placeholder="Key skills, responsibilities, etc."
               value={newJob.requirements || ''}
               onChange={e => setNewJob({...newJob, requirements: e.target.value})}
               required
             />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="Min Age" 
              type="number" 
              value={newJob.minAge}
              onChange={e => setNewJob({...newJob, minAge: parseInt(e.target.value)})}
              required
            />
            <Input 
              label="Max Age" 
              type="number" 
              value={newJob.maxAge}
              onChange={e => setNewJob({...newJob, maxAge: parseInt(e.target.value)})}
              required
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <Button type="submit">Publish Job Post</Button>
          </div>
        </form>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold mb-4 text-slate-800">Your Active Job Posts</h2>
        <div className="grid grid-cols-1 gap-4">
          {jobs.filter(j => j.orgId === currentUser?.id).length === 0 ? (
            <p className="text-slate-500 italic">No jobs posted yet.</p>
          ) : (
            jobs.filter(j => j.orgId === currentUser?.id).map(job => (
              <div key={job.id} className="border border-slate-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">{job.title}</h3>
                    <p className="text-slate-500 text-sm flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {job.location}
                    </p>
                  </div>
                  <span className="text-xs font-medium bg-slate-100 px-2 py-1 rounded text-slate-600">
                    Age: {job.minAge}-{job.maxAge}
                  </span>
                </div>
                <div className="mt-4 flex gap-2">
                  <div className="text-sm text-slate-600">
                    <strong>Applicants:</strong> {applications.filter(a => a.jobId === job.id).length}
                  </div>
                </div>
                {/* Org could view applicants here */}
                {applications.filter(a => a.jobId === job.id).length > 0 && (
                  <div className="mt-4 border-t pt-4">
                    <h4 className="text-sm font-semibold mb-2">Recent Applicants (AI Scored)</h4>
                    <div className="space-y-2">
                      {applications.filter(a => a.jobId === job.id).map(app => (
                        <div key={app.id} className="text-sm bg-slate-50 p-2 rounded flex justify-between items-center">
                          <span>Applicant ID: {app.applicantId}</span>
                          <span className={`font-mono font-bold ${app.aiMatchScore && app.aiMatchScore > 80 ? 'text-green-600' : 'text-amber-600'}`}>
                            {app.aiMatchScore}% Match
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderApplicantDashboard = () => {
    const applicant = currentUser as Applicant;
    const isProfileComplete = applicant.nin && applicant.cvBase64;

    if (currentView === 'PROFILE') {
      return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">My Profile</h2>
            <Button variant="outline" onClick={() => setCurrentView('DASHBOARD')}>Cancel</Button>
          </div>
          
          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input 
                label="First Name" 
                value={applicantForm.firstName || ''} 
                onChange={e => setApplicantForm({...applicantForm, firstName: e.target.value})}
                required
              />
              <Input 
                label="Last Name" 
                value={applicantForm.lastName || ''} 
                onChange={e => setApplicantForm({...applicantForm, lastName: e.target.value})}
                required
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input 
                label="Phone Number" 
                type="tel"
                value={applicantForm.phone || ''} 
                onChange={e => setApplicantForm({...applicantForm, phone: e.target.value})}
                required
              />
              <Input 
                label="Date of Birth" 
                type="date"
                value={applicantForm.dateOfBirth || ''} 
                onChange={e => setApplicantForm({...applicantForm, dateOfBirth: e.target.value})}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="flex flex-col gap-1 mb-4">
                  <label className="text-sm font-semibold text-slate-700">Gender</label>
                  <select 
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={applicantForm.gender || 'Male'}
                    onChange={(e) => setApplicantForm({...applicantForm, gender: e.target.value})}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
               <Input 
                label="Qualification" 
                value={applicantForm.qualification || ''} 
                onChange={e => setApplicantForm({...applicantForm, qualification: e.target.value})}
                required
              />
            </div>

            <Input 
              label="Address" 
              value={applicantForm.address || ''} 
              onChange={e => setApplicantForm({...applicantForm, address: e.target.value})}
              required
            />

            <Input 
              label="National ID Number (NIN)" 
              value={applicantForm.nin || ''} 
              onChange={e => setApplicantForm({...applicantForm, nin: e.target.value})}
              placeholder="Required for background check"
              required
            />

            <Input 
              label="Desired Job Title" 
              value={applicantForm.desiredJob || ''} 
              onChange={e => setApplicantForm({...applicantForm, desiredJob: e.target.value})}
              required
            />

            <div>
               <label className="text-sm font-semibold text-slate-700 mb-1 block">Skills (comma separated)</label>
               <Input 
                 label=""
                 placeholder="React, TypeScript, Design..."
                 value={applicantForm.skills?.join(', ') || ''}
                 onChange={e => setApplicantForm({...applicantForm, skills: e.target.value.split(',').map(s => s.trim())})}
               />
            </div>

            <div className="bg-slate-50 p-4 rounded-lg border border-dashed border-slate-300">
               <label className="block text-sm font-semibold text-slate-700 mb-2">Upload CV / Resume</label>
               <input 
                 type="file" 
                 accept=".pdf,.doc,.docx,.txt,.jpg,.png" 
                 onChange={handleFileChange}
                 className="block w-full text-sm text-slate-500
                   file:mr-4 file:py-2 file:px-4
                   file:rounded-full file:border-0
                   file:text-sm file:font-semibold
                   file:bg-indigo-50 file:text-indigo-700
                   hover:file:bg-indigo-100
                 "
               />
               {applicantForm.cvBase64 && (
                 <p className="mt-2 text-xs text-green-600 flex items-center gap-1">
                   <CheckCircle className="w-3 h-3" /> CV Uploaded
                 </p>
               )}
            </div>

            <Button type="submit" className="w-full">Save Profile</Button>
          </form>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {!isProfileComplete && (
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex justify-between items-center text-amber-800">
            <span className="flex items-center gap-2">
              <UserIcon className="w-5 h-5" />
              Complete your profile (NIN & CV) to start applying.
            </span>
            <Button variant="secondary" onClick={() => setCurrentView('PROFILE')} className="text-sm py-1">
              Complete Profile
            </Button>
          </div>
        )}

        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-slate-800">Available Opportunities</h2>
          <Button variant="outline" onClick={() => setCurrentView('PROFILE')}>
            Edit Profile
          </Button>
        </div>
        
        <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 mb-6">
           <h3 className="font-bold text-indigo-900 flex items-center gap-2">
             <Briefcase className="w-5 h-5"/> Welcome, {applicant.firstName}!
           </h3>
           <p className="text-indigo-700 text-sm mt-1">
             Looking for <strong>{applicant.desiredJob}</strong> roles.
           </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jobs.length === 0 ? (
            <div className="md:col-span-2 text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
               <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3"/>
               <h3 className="text-lg font-medium text-slate-900">No Job Openings</h3>
               <p className="text-slate-500">Check back later for new opportunities.</p>
            </div>
          ) : (
            jobs.map(job => {
              const hasApplied = applications.some(a => a.jobId === job.id && a.applicantId === currentUser?.id);
              return (
                <div key={job.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between hover:border-indigo-200 transition-all">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg text-slate-900">{job.title}</h3>
                      <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded font-medium">
                        {job.orgName}
                      </span>
                    </div>
                    <p className="text-slate-500 text-sm mb-4 flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> {job.location}
                    </p>
                    
                    <div className="mb-4">
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Requirements</h4>
                      <p className="text-sm text-slate-600 whitespace-pre-line line-clamp-3">
                        {job.requirements}
                      </p>
                    </div>
                    
                    <div className="flex gap-2 text-xs text-slate-500 mb-6">
                      <span className="bg-slate-100 px-2 py-1 rounded">Age: {job.minAge}-{job.maxAge}</span>
                    </div>
                  </div>

                  <Button 
                    disabled={hasApplied || !isProfileComplete}
                    variant={hasApplied ? 'secondary' : 'primary'}
                    onClick={() => handleApply(job)}
                    className="w-full"
                  >
                    {hasApplied ? 'Applied' : 'Apply Now'}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* HEADER */}
      {currentView !== 'LANDING' && currentView !== 'AUTH' && (
        <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2 font-bold text-xl text-indigo-600 cursor-pointer" onClick={() => setCurrentView('DASHBOARD')}>
              <Briefcase className="w-6 h-6" /> TalentAI
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-right hidden sm:block">
                <div className="font-semibold text-slate-800">{currentUser?.name}</div>
                <div className="text-slate-500 text-xs">{currentUser?.type}</div>
              </div>
              <Button variant="outline" onClick={handleLogout} className="py-1 text-sm border-slate-200">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </header>
      )}

      {/* MAIN CONTENT */}
      <main className={currentView === 'LANDING' || currentView === 'AUTH' ? '' : 'max-w-5xl mx-auto px-4 py-8'}>
        {currentView === 'LANDING' && renderLanding()}
        {currentView === 'AUTH' && renderAuth()}
        {currentUser?.type === 'ORGANIZATION' && currentView === 'DASHBOARD' && renderOrgDashboard()}
        {currentUser?.type === 'APPLICANT' && (currentView === 'DASHBOARD' || currentView === 'PROFILE') && renderApplicantDashboard()}
      </main>
    </div>
  );
};

export default App;