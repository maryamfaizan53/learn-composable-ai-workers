# Step 14: the worker's computer. Node, the approved scripts, and an empty working folder. No key, no package manager
# step, nothing downloaded when it runs. The scripts belong to root, so a job can't change them; jobs run as "node".
# Pinned by digest, so the same scripts run on the same machine until I change it here and in computer/*.yaml.
FROM node:24-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6
COPY --chown=root:root computer/jobs/ /opt/jobs/
RUN echo '{"type":"module"}' > /opt/jobs/package.json && chmod -R a-w /opt/jobs && mkdir /work && chown node:node /work
CMD ["sleep", "infinity"]
