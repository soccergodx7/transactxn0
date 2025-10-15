import { UseFormReturn } from 'react-hook-form';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { ReviewAndSubmit, AccountApplicationData } from '@/types/accountApplication';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Edit } from 'lucide-react';

interface ReviewAndSubmitStepProps {
  form: UseFormReturn<ReviewAndSubmit>;
  applicationData: AccountApplicationData;
  onEditStep: (step: number) => void;
}

export const ReviewAndSubmitStep = ({ form, applicationData, onEditStep }: ReviewAndSubmitStepProps) => {
  const { personalInformation, accountDetails, identityVerification, security } = applicationData;

  return (
    <Form {...form}>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold mb-2">Review & Declaration</h2>
          <p className="text-muted-foreground">
            Please review your information carefully before submitting your application.
          </p>
        </div>

        <div className="space-y-6">
          {/* Personal Information Section */}
          <div className="p-4 border rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Personal Information</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onEditStep(1)}
                className="gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </Button>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Full Name</p>
                <p className="font-medium">
                  {personalInformation.title} {personalInformation.firstName} {personalInformation.middleName} {personalInformation.lastName}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Date of Birth</p>
                <p className="font-medium">
                  {personalInformation.dateOfBirth ? format(personalInformation.dateOfBirth, 'PPP') : 'N/A'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground">Address</p>
                <p className="font-medium">
                  {personalInformation.streetAddress}
                  {personalInformation.apartment && `, ${personalInformation.apartment}`}
                  <br />
                  {personalInformation.city}, {personalInformation.state} {personalInformation.postalCode}
                  <br />
                  {personalInformation.country}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="font-medium">{personalInformation.phoneNumber}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Email</p>
                <p className="font-medium">{personalInformation.email}</p>
              </div>
            </div>
          </div>

          {/* Account Details Section */}
          <div className="p-4 border rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Account Details</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onEditStep(2)}
                className="gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </Button>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Account Ownership</p>
                <p className="font-medium capitalize">{accountDetails.accountOwnership}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Account Type</p>
                <p className="font-medium capitalize">{accountDetails.accountType.replace('-', ' ')}</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground">Account Name</p>
                <p className="font-medium">{accountDetails.accountName}</p>
              </div>
              {accountDetails.accountOwnership === 'corporate' && (
                <>
                  <div>
                    <p className="text-muted-foreground">Company Name</p>
                    <p className="font-medium">{accountDetails.companyName}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Registration Number</p>
                    <p className="font-medium">{accountDetails.businessRegistrationNumber}</p>
                  </div>
                </>
              )}
              {accountDetails.employmentStatus && (
                <div>
                  <p className="text-muted-foreground">Employment Status</p>
                  <p className="font-medium">{accountDetails.employmentStatus}</p>
                </div>
              )}
              {accountDetails.sourceOfFunds && (
                <div>
                  <p className="text-muted-foreground">Source of Funds</p>
                  <p className="font-medium">{accountDetails.sourceOfFunds}</p>
                </div>
              )}
            </div>
          </div>

          {/* Identity Verification Section */}
          <div className="p-4 border rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Identity Verification</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onEditStep(3)}
                className="gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </Button>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">ID Type</p>
                <p className="font-medium">{identityVerification.idType}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ID Number</p>
                <p className="font-medium">{identityVerification.idNumber}</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground">Full Name on ID</p>
                <p className="font-medium">{identityVerification.idFullName}</p>
              </div>
              <div>
                <p className="text-muted-foreground">ID Document</p>
                <p className="font-medium">{identityVerification.idDocument?.name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Proof of Address</p>
                <p className="font-medium">{identityVerification.proofOfAddressDocument?.name}</p>
              </div>
            </div>
          </div>

          {/* Security & Next of Kin Section */}
          <div className="p-4 border rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Security & Next of Kin</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onEditStep(4)}
                className="gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit
              </Button>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Username</p>
                <p className="font-medium">{security.desiredUsername}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Password</p>
                <p className="font-medium">••••••••</p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground">Next of Kin</p>
                <p className="font-medium">
                  {security.nextOfKinName} ({security.nextOfKinRelationship})
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Contact Phone</p>
                <p className="font-medium">{security.nextOfKinPhone}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Contact Email</p>
                <p className="font-medium">{security.nextOfKinEmail}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
          <h3 className="text-lg font-semibold">Terms & Conditions</h3>
          
          <FormField
            control={form.control}
            name="termsAccepted"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="font-normal">
                    I agree to the <span className="text-primary underline cursor-pointer">Terms & Conditions</span> and{' '}
                    <span className="text-primary underline cursor-pointer">Privacy Policy</span> *
                  </FormLabel>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="accuracyConfirmed"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="font-normal">
                    I confirm that all the information provided is true and accurate *
                  </FormLabel>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="electronicConsent"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="font-normal">
                    I consent to electronic communications and records *
                  </FormLabel>
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />
        </div>
      </div>
    </Form>
  );
};
