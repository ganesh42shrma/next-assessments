# HR Theme Color Palette Reference

## Simplified Color Palette
- **White**: `#FFFFFF` - Cards, backgrounds, secondary buttons
- **Cream**: `#F5F5DC` (rgb(245, 245, 220)) - Headers, secondary buttons, subtle accents
- **Gray**: `#4A5568` (rgb(74, 85, 104)) - Primary buttons, important elements
- **Black**: `#000000` (rgb(0, 0, 0)) - Text color

## Usage Guidelines

### Primary Colors
- **White (#FFFFFF)**: 
  - Card backgrounds
  - Section backgrounds
  - Secondary buttons
  - Subtle areas

### Secondary Colors  
- **Cream (#F5F5DC)**:
  - Headers and important sections
  - Secondary buttons
  - Progress bars
  - Secondary badges
  - Icons and subtle accents

### Accent Colors
- **Gray (#4A5568)**:
  - Primary buttons
  - Primary badges
  - Important interactive elements
  - Call-to-action buttons

### Text Colors
- **Black (#000000)**:
  - All text content
  - Primary text (100% opacity)
  - Secondary text (70% opacity)
  - Muted text (50% opacity)

## Component Mapping

### Headers
- Background: Cream
- Text: Black
- Border: Cream dark

### Buttons
- Primary: Gray background, white text
- Secondary: Cream background, black text
- Hover: Darker shades of base colors

### Cards
- Background: White
- Header: White (or light cream if needed)
- Border: Light gray

### Progress Bars
- Background: Light gray
- Fill: Cream

### Badges
- Primary: Gray background, white text
- Secondary: Cream background, black text
- Success: Cream background, black text
- Warning: Light gray background, white text
- Danger: Dark gray background, white text

### Text Colors
- Primary: Black (#000000)
- Secondary: Black with 70% opacity
- Muted: Black with 50% opacity
- On colored backgrounds: Black (#000000)

## CSS Classes

### Utility Classes
- `.hr-theme` - Main theme container
- `.hr-text-primary` - Primary text color
- `.hr-text-secondary` - Secondary text color
- `.hr-text-muted` - Muted text color

### Component Classes
- `.hr-header` - Header styling
- `.hr-btn-primary` - Primary button (gray background)
- `.hr-btn-secondary` - Secondary button (cream background)
- `.hr-btn-on-cream` - Primary button on cream background (gray background)
- `.hr-btn-secondary-on-cream` - Secondary button on cream background (white background)
- `.hr-card` - Card styling
- `.hr-card-header` - Card header
- `.hr-progress` - Progress bar background
- `.hr-progress-fill` - Progress bar fill
- `.hr-badge-primary` - Primary badge
- `.hr-badge-secondary` - Secondary badge
- `.hr-badge-success` - Success badge
- `.hr-badge-warning` - Warning badge
- `.hr-badge-danger` - Danger badge

## Button Usage Guidelines

### On White Backgrounds:
- **Primary Actions**: Use `.hr-btn-primary` (gray background, white text)
- **Secondary Actions**: Use `.hr-btn-secondary` (cream background, black text)

### On Cream Backgrounds:
- **Primary Actions**: Use `.hr-btn-on-cream` (gray background, white text)
- **Secondary Actions**: Use `.hr-btn-secondary-on-cream` (white background, black text)

### Examples:
```jsx
// On white background
<Button className="hr-btn-primary">Save Changes</Button>
<Button className="hr-btn-secondary">Cancel</Button>

// On cream background (like headers)
<Button className="hr-btn-on-cream">Save Changes</Button>
<Button className="hr-btn-secondary-on-cream">Cancel</Button>
```

## Implementation Notes

1. **Consistency**: All HR pages should use the `hr-theme` class on the main container
2. **Accessibility**: Ensure sufficient contrast between text and backgrounds
3. **Hover States**: Use darker shades of base colors for interactive elements
4. **Button Contrast**: Use appropriate button classes based on background color
5. **Spacing**: Maintain consistent spacing and padding throughout

## Future Extensions

This theme can be extended for other roles by:
1. Creating new CSS files (e.g., `admin-theme.css`, `user-theme.css`)
2. Using different color palettes for each role
3. Maintaining the same class structure for consistency
4. Updating the main container class name (e.g., `admin-theme`, `user-theme`)

## Files Modified
- `src/styles/hr-theme.css` - Theme definitions
- `src/app/(hr)/submissions/[id]/page.tsx` - HR submission detail page
- `HR_THEME_REFERENCE.md` - This reference document
