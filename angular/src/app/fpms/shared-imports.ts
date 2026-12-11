import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FPMS_PIPES } from '@shared/fpms/pipes';
import { FPMS_UI } from '@shared/fpms/ui';
import { ReviewFormDirective } from '@shared/fpms/feedback';
import { FormRowAlignDirective } from '@shared/fpms/form-row.directive';
import { PhoneInputDirective } from '@shared/fpms/phone';
import { RowNavigationDirective } from '@shared/fpms/row-navigation.directive';
import { StrictNumberInputDirective } from '@shared/fpms/strict-number-input.directive';
import { DialogAccessibilityDirective } from '@shared/fpms/dialog-accessibility.directive';
import { RadioGroupKeysDirective } from '@shared/fpms/radio-group-keys.directive';
import { GroupOptionsPipe, OptionsPipe, SearchSelectComponent } from '@shared/fpms/search-select.component';
import { RefComponent } from '@shared/fpms/ref.component';

/** Common imports for FPMS standalone pages. */
export const FPMS_IMPORTS = [CommonModule, FormsModule, RouterLink, ...FPMS_PIPES, ...FPMS_UI, ReviewFormDirective, FormRowAlignDirective, PhoneInputDirective, RowNavigationDirective, StrictNumberInputDirective, DialogAccessibilityDirective, RadioGroupKeysDirective, SearchSelectComponent, OptionsPipe, GroupOptionsPipe, RefComponent];
