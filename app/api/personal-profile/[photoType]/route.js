import { proxyPersonalProfileRequest } from "../proxy";

async function handle(request, context) {
  const { photoType } = await context.params;
  return proxyPersonalProfileRequest(request, [photoType]);
}

export async function PATCH(request, context) {
  return handle(request, context);
}

export async function DELETE(request, context) {
  return handle(request, context);
}
